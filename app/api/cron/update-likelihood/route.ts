/**
 * Vercel Cron Job: Update Likelihood Data
 * Runs every 5-10 minutes to update probability history for active markets
 * 
 * Configure in vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/update-likelihood",
 *     "schedule": "0,8,16,24,32,40,48,56 * * * *"
 *   }]
 * }
 * 
 * Note: Cron schedule runs every 8 minutes (at minutes 0, 8, 16, 24, 32, 40, 48, 56)
 */

import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabaseService";
import { detectDataSourceType, shouldUseExternalData } from "@/lib/markets/dataSources";
import { getSportsApiProvider } from "@/lib/markets/sportsApi";
import { getFinanceApiProvider } from "@/lib/markets/financeApi";
import type { Market } from "@/types/db";
import type { ProbabilityPoint } from "@/lib/markets/demoTrading";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutes max

// Verify the request is from Vercel Cron
function verifyCronRequest(request: Request): boolean {
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${process.env.CRON_SECRET}`;
}

export async function GET(request: Request) {
  // Verify this is a legitimate cron request
  if (process.env.CRON_SECRET && !verifyCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createSupabaseServiceClient();

    // Get active markets (open or recently closed)
    const { data: markets, error: marketsError } = await supabase
      .from("markets")
      .select("*")
      .in("status", ["open", "closed"])
      .limit(50); // Limit to prevent timeout

    if (marketsError) {
      throw new Error(`Failed to fetch markets: ${marketsError.message}`);
    }

    if (!markets || markets.length === 0) {
      return NextResponse.json({
        message: "No active markets to update",
        updated: 0
      });
    }

    let updated = 0;
    let errors = 0;

    for (const market of markets) {
      try {
        const marketData = market as Market;
        const sourceType = detectDataSourceType(marketData);
        
        // Fetch external data if available
        let externalPoints: ProbabilityPoint[] = [];
        let dataSource = "predictions";

        if (shouldUseExternalData(marketData)) {
          if (sourceType === "sports") {
            const sportsProvider = getSportsApiProvider();
            if (sportsProvider?.isAvailable()) {
              externalPoints = await sportsProvider.fetchMarketData(marketData);
              dataSource = "sports";
            }
          } else if (sourceType === "finance") {
            const financeProvider = getFinanceApiProvider();
            if (financeProvider?.isAvailable()) {
              externalPoints = await financeProvider.fetchMarketData(marketData);
              dataSource = "finance";
            }
          }
        }

        // Store probability history points
        if (externalPoints.length > 0) {
          const historyRecords = externalPoints.map((point) => ({
            market_id: market.id,
            timestamp: new Date(point.t).toISOString(),
            yes_probability: point.p,
            data_source: dataSource,
            metadata: { source_type: sourceType }
          }));

          // Insert or update history (upsert based on market_id + timestamp)
          for (const record of historyRecords) {
            await supabase
              .from("market_probability_history")
              .upsert(record, {
                onConflict: "market_id,timestamp",
                ignoreDuplicates: false
              });
          }

          updated++;
        }
      } catch (error) {
        errors++;
        console.error(`Error updating likelihood for market ${market.id}:`, error);
      }

      // Small delay to avoid rate limits
      await new Promise((resolve) => setTimeout(resolve, 200));
    }

    return NextResponse.json({
      message: "Likelihood update completed",
      total_markets: markets.length,
      updated,
      errors,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error in likelihood update cron job:", error);
    return NextResponse.json(
      {
        error: "Failed to update likelihood data",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
