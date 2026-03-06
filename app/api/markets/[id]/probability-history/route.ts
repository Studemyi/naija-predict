import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabaseService";
import { generateDemoDataForGaps, estimateInitialProbability } from "@/lib/markets/demoTrading";
import { getSiteSetting } from "@/lib/siteSettings";
import type { Market } from "@/types/db";
import { detectDataSourceType, shouldUseExternalData, getAvailableDataSources } from "@/lib/markets/dataSources";
import { getSportsApiProvider } from "@/lib/markets/sportsApi";
import { getFinanceApiProvider } from "@/lib/markets/financeApi";
import type { ProbabilityPoint } from "@/lib/markets/demoTrading";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const id = params.id;
  if (!id) {
    return NextResponse.json({ error: "Missing market id" }, { status: 400 });
  }

  let supabase;
  try {
    supabase = createSupabaseServiceClient();
  } catch {
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 }
    );
  }

  const isUuid = UUID_REGEX.test(id);
  const { data: market, error: marketError } = await supabase
    .from("markets")
    .select("*")
    .eq(isUuid ? "id" : "slug", id)
    .maybeSingle();

  if (marketError || !market) {
    return NextResponse.json(
      { error: marketError?.message ?? "Market not found" },
      { status: marketError ? 500 : 404 }
    );
  }

  const { data: outcomes, error: outcomesError } = await supabase
    .from("market_outcomes")
    .select("id, label")
    .eq("market_id", market.id);

  if (outcomesError || !outcomes || outcomes.length < 2) {
    return NextResponse.json({ history: [] });
  }

  const outcomeIdToLabel = new Map<string, string>();
  for (const o of outcomes) {
    const label = (o.label ?? "").trim().toUpperCase();
    outcomeIdToLabel.set(o.id, label);
  }

  const { data: predictions, error: predError } = await supabase
    .from("predictions")
    .select("market_outcome_id, stake_amount, created_at")
    .eq("market_id", market.id)
    .order("created_at", { ascending: true });

  // Calculate probability from predictions
  const history: { t: number; p: number }[] = [];

  let cumYes = 0;
  let cumNo = 0;

  if (predictions && predictions.length > 0) {
    for (const p of predictions) {
      const typed = p as {
        market_outcome_id: string;
        stake_amount: number;
        created_at: string;
      };
      const label = outcomeIdToLabel.get(typed.market_outcome_id);
      const stake = Number(typed.stake_amount ?? 0);
      if (stake <= 0) continue;

      if (label === "YES") {
        cumYes += stake;
      } else if (label === "NO") {
        cumNo += stake;
      }

      const total = cumYes + cumNo;
      if (total === 0) continue;

      const yesPct = Math.round((cumYes / total) * 100);
      const timestamp = new Date(typed.created_at).getTime();
      history.push({ t: timestamp, p: yesPct });
    }
  }

  // Check data source settings
  const likelihoodSettings = await getSiteSetting<{ data_sources?: "demo_only" | "external_only" | "both" }>("likelihood_data_sources");
  const dataSourceMode = likelihoodSettings?.data_sources || "both";
  const useDemoData = dataSourceMode !== "external_only";
  const useExternalData = dataSourceMode !== "demo_only";

  // Try to fetch external data if enabled
  let externalData: ProbabilityPoint[] = [];
  let externalDataSource = "";

  if (useExternalData && market) {
    const sourceType = detectDataSourceType(market as Market);
    
    try {
      if (sourceType === "sports") {
        const sportsProvider = getSportsApiProvider();
        if (sportsProvider?.isAvailable()) {
          externalData = await sportsProvider.fetchMarketData(market as Market);
          externalDataSource = "sports";
        }
      } else if (sourceType === "finance") {
        const financeProvider = getFinanceApiProvider();
        if (financeProvider?.isAvailable()) {
          externalData = await financeProvider.fetchMarketData(market as Market);
          externalDataSource = "finance";
        }
      }
    } catch (error) {
      console.error("Error fetching external data:", error);
      // Continue with fallback data
    }
  }

  // Combine prediction data with external data
  const combinedHistory = combineDataSources(history, externalData, {
    predictionWeight: 0.7,
    externalWeight: 0.3
  });

  // Enhance with demo trading data if enabled and needed
  if (useDemoData && market) {
    const minPointsForRealData = 5;
    const hasInsufficientData = combinedHistory.length < minPointsForRealData;

    if (hasInsufficientData || combinedHistory.length === 0) {
      // Generate demo data to fill gaps or provide initial data
      const initialProb = combinedHistory.length > 0 
        ? combinedHistory[0].p 
        : estimateInitialProbability(market as Market);
      const finalProb = combinedHistory.length > 0 
        ? combinedHistory[combinedHistory.length - 1].p 
        : initialProb;
      
      // Estimate trend based on existing data
      const trendStrength = combinedHistory.length > 1 
        ? (finalProb - initialProb) / combinedHistory.length / 10
        : 0;

      const enhancedHistory = generateDemoDataForGaps(combinedHistory, {
        market: market as Market,
        startProbability: initialProb,
        volatility: 0.3,
        trendStrength: trendStrength,
        numPoints: 30,
        intervalMinutes: 15
      });

      const dataSourceLabel = getDataSourceLabel(
        history.length > 0,
        externalData.length > 0,
        true
      );

      return NextResponse.json({ 
        history: enhancedHistory,
        data_source: dataSourceLabel
      });
    } else {
      // Fill small gaps in existing data
      const enhancedHistory = generateDemoDataForGaps(combinedHistory, {
        market: market as Market,
        startProbability: combinedHistory[0].p,
        volatility: 0.2,
        trendStrength: 0,
        numPoints: 10,
        intervalMinutes: 15
      });

      const dataSourceLabel = getDataSourceLabel(
        history.length > 0,
        externalData.length > 0,
        true
      );

      return NextResponse.json({ 
        history: enhancedHistory,
        data_source: dataSourceLabel
      });
    }
  }

  // Return combined data without demo enhancement
  const dataSourceLabel = getDataSourceLabel(
    history.length > 0,
    externalData.length > 0,
    false
  );

  return NextResponse.json({ 
    history: combinedHistory.length > 0 ? combinedHistory : history,
    data_source: dataSourceLabel
  });
}

/**
 * Combines prediction data with external API data using weighted average
 */
function combineDataSources(
  predictionData: ProbabilityPoint[],
  externalData: ProbabilityPoint[],
  weights: { predictionWeight: number; externalWeight: number }
): ProbabilityPoint[] {
  if (externalData.length === 0) {
    return predictionData;
  }

  if (predictionData.length === 0) {
    return externalData;
  }

  // Create a map of timestamps to probabilities
  const combinedMap = new Map<number, { prediction?: number; external?: number }>();

  // Add prediction data
  for (const point of predictionData) {
    const roundedTime = Math.floor(point.t / (15 * 60 * 1000)) * (15 * 60 * 1000); // Round to 15-min intervals
    combinedMap.set(roundedTime, { prediction: point.p });
  }

  // Add external data
  for (const point of externalData) {
    const roundedTime = Math.floor(point.t / (15 * 60 * 1000)) * (15 * 60 * 1000);
    const existing = combinedMap.get(roundedTime) || {};
    existing.external = point.p;
    combinedMap.set(roundedTime, existing);
  }

  // Combine probabilities
  const combined: ProbabilityPoint[] = [];
  for (const [timestamp, data] of combinedMap.entries()) {
    let probability = 50;

    if (data.prediction !== undefined && data.external !== undefined) {
      // Weighted average
      probability = Math.round(
        data.prediction * weights.predictionWeight +
        data.external * weights.externalWeight
      );
    } else if (data.prediction !== undefined) {
      probability = data.prediction;
    } else if (data.external !== undefined) {
      probability = data.external;
    }

    combined.push({
      t: timestamp,
      p: Math.max(10, Math.min(90, probability))
    });
  }

  return combined.sort((a, b) => a.t - b.t);
}

/**
 * Generates a human-readable data source label
 */
function getDataSourceLabel(
  hasPredictions: boolean,
  hasExternal: boolean,
  hasDemo: boolean
): string {
  const sources: string[] = [];
  if (hasPredictions) sources.push("predictions");
  if (hasExternal) sources.push("external");
  if (hasDemo) sources.push("demo");

  if (sources.length === 0) return "unknown";
  if (sources.length === 1) return sources[0];
  return sources.join("+");
}
