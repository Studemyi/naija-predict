import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import type { Market, MarketOutcome, Prediction } from "@/types/db";
import { MarketsView } from "@/components/MarketsView";
import { TrendingMarketsBento } from "@/components/TrendingMarketsBento";
import { getTrendingMarkets, type TrendingMarket } from "@/lib/trendingMarkets";
import { getSiteSetting } from "@/lib/siteSettings";

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function MarketsPage({ searchParams }: Props) {
  const { q: query } = await searchParams;
  const supabase = await createSupabaseServerClient();

  // Check if trending markets is enabled and fetch trending markets
  const trendingSettings = await getSiteSetting<{
    enabled?: boolean;
    limit?: number;
    window_hours?: number;
    min_views?: number;
    algorithm?: "views" | "volume" | "views_and_volume";
  }>("trending_markets");

  let trendingMarkets: TrendingMarket[] = [];
  
  if (trendingSettings?.enabled !== false) {
    trendingMarkets = await getTrendingMarkets({
      limit: trendingSettings?.limit ?? 4,
      windowHours: trendingSettings?.window_hours ?? 24,
      minViews: trendingSettings?.min_views ?? 3,
      algorithm: trendingSettings?.algorithm ?? "views"
    });
  }

  const [
    { data: { user } },
    { data: markets }
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("markets").select("*").eq("status", "open").order("closes_at", { ascending: true })
  ]);

  // Fallback: If no trending markets, show recent markets as trending
  if (trendingMarkets.length === 0 && markets && markets.length > 0) {
    const limit = trendingSettings?.limit ?? 4;
    const recentMarkets = (markets as Market[]).slice(0, limit);
    trendingMarkets = recentMarkets.map((market) => ({
      id: market.id,
      slug: market.slug ?? null,
      title: market.title,
      category: market.category,
      tags: market.tags ?? [],
      image_url: market.image_url ?? null,
      closes_at: market.closes_at ?? null,
      view_count: 0,
      total_volume: undefined
    }));
  }

  let list = (markets ?? []) as Market[];
  if (query?.trim()) {
    const lower = query.trim().toLowerCase();
    list = list.filter(
      (m) =>
        (m.title && m.title.toLowerCase().includes(lower)) ||
        (m.description && m.description.toLowerCase().includes(lower)) ||
        (m.tags && m.tags.some((t: string) => t.toLowerCase().includes(lower)))
    );
  }

  const marketIds = list.map((m) => m.id);
  const outcomesByMarketId: Record<string, MarketOutcome[]> = {};
  let volumeByMarketId: Record<string, { outcomeId: string; label: string; volume: number }[]> = {};

  if (marketIds.length > 0) {
    const volumeClient = getSupabaseServiceClientIfAvailable();
    const clientForVolume = volumeClient ?? supabase;

    const [{ data: outcomes }, { data: predVolume }] = await Promise.all([
      supabase
        .from("market_outcomes")
        .select("*")
        .in("market_id", marketIds)
        .order("created_at", { ascending: true }),
      clientForVolume
        .from("predictions")
        .select("market_id, market_outcome_id, stake_amount")
        .in("market_id", marketIds)
    ]);

    const seenLabelsByMarket = new Map<string, Set<string>>();
    for (const o of outcomes ?? []) {
      const typed = o as MarketOutcome;
      const marketId = typed.market_id;
      const normLabel = typed.label.trim().toUpperCase();

      let seenForMarket = seenLabelsByMarket.get(marketId);
      if (!seenForMarket) {
        seenForMarket = new Set<string>();
        seenLabelsByMarket.set(marketId, seenForMarket);
      }
      // Skip duplicate labels so each market only shows one card per outcome label (e.g. a single YES/NO pair)
      if (seenForMarket.has(normLabel)) continue;
      seenForMarket.add(normLabel);

      if (!outcomesByMarketId[marketId]) {
        outcomesByMarketId[marketId] = [];
      }
      outcomesByMarketId[marketId].push(typed);
    }

    const volByMarketOutcome = new Map<string, number>();
    for (const p of predVolume ?? []) {
      const typed = p as { market_id: string; market_outcome_id: string; stake_amount: number };
      const key = `${typed.market_id}:${typed.market_outcome_id}`;
      volByMarketOutcome.set(key, (volByMarketOutcome.get(key) ?? 0) + Number(typed.stake_amount));
    }

    for (const mid of marketIds) {
      const marketOutcomes = outcomesByMarketId[mid] ?? [];
      const byLabel = new Map<string, number>();
      for (const o of marketOutcomes) {
        const vol = volByMarketOutcome.get(`${mid}:${o.id}`) ?? 0;
        const normLabel = o.label.trim().toUpperCase();
        byLabel.set(normLabel, (byLabel.get(normLabel) ?? 0) + vol);
      }
      const totalVol = [...byLabel.values()].reduce((s, v) => s + v, 0);
      if (totalVol > 0 && byLabel.size >= 2) {
        const order = (l: string) => (l === "YES" ? 0 : 1);
        const entries = [...byLabel.entries()]
          .map(([label, volume]) => ({ outcomeId: "", label, volume }))
          .sort((a, b) => order(a.label) - order(b.label));
        volumeByMarketId[mid] = entries;
      }
    }
  }

  let userPredictionByMarketId: Record<
    string,
    { outcomeLabel: string; status: string }
  > = {};
  if (user && marketIds.length > 0) {
    const { data: appUser } = await supabase
      .from("users")
      .select("id")
      .eq("auth_user_id", user.id)
      .limit(1)
      .maybeSingle();
    if (appUser) {
      const { data: predictions } = await supabase
        .from("predictions")
        .select("id, market_id, market_outcome_id, status")
        .eq("user_id", appUser.id)
        .in("market_id", marketIds)
        .order("created_at", { ascending: false });

      const outcomeIds = new Set(
        (predictions ?? []).map((p: { market_outcome_id: string }) => p.market_outcome_id)
      );
      let outcomeLabels: Record<string, string> = {};
      if (outcomeIds.size > 0) {
        const { data: outcomesForLabels } = await supabase
          .from("market_outcomes")
          .select("id, label")
          .in("id", Array.from(outcomeIds));
        for (const row of outcomesForLabels ?? []) {
          outcomeLabels[(row as { id: string; label: string }).id] = (row as { id: string; label: string }).label;
        }
      }
      for (const p of (predictions ?? []) as (Prediction & { market_outcome_id: string })[]) {
        if (!userPredictionByMarketId[p.market_id]) {
          userPredictionByMarketId[p.market_id] = {
            outcomeLabel: outcomeLabels[p.market_outcome_id] ?? "—",
            status: p.status
          };
        }
      }
    }
  }

  const hasMarkets = list.length > 0;

  return (
    <div className="space-y-6">
      {/* Markets hero strip */}
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-900 via-black to-emerald-700 p-4 text-emerald-50 shadow-lg md:p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300 mt-1">
              Live Nigerian markets
            </p>
            <h1 className="heading-page mt-1 text-white md:text-3xl">
              Live markets
            </h1>
            <p className="lead mt-1 max-w-xl text-emerald-100/90 md:text-sm">
              The market reflects what Nigeria believes — right now. Track
              sentiment on policy, FX, sports, and culture in one place.
            </p>
          </div>
        </div>
      </div>

      {/* Trending markets section */}
      <TrendingMarketsBento initialMarkets={trendingMarkets} />

      {hasMarkets ? (
        <MarketsView
          markets={list}
          outcomesByMarketId={outcomesByMarketId}
          volumeByMarketId={volumeByMarketId}
          userPredictionByMarketId={userPredictionByMarketId}
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-emerald-400/40 bg-white/60 p-6 text-center text-sm text-gray-700 dark:bg-slate-900/60 dark:text-gray-200">
          <p className="font-semibold text-primary">
            {query?.trim() ? "No markets match your search." : "No open markets yet."}
          </p>
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            {query?.trim()
              ? "Try a different search term."
              : "Check back soon for fresh Nigerian questions on policy, FX, sports, culture, and more."}
          </p>
        </div>
      )}
    </div>
  );
}
