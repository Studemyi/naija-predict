import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import type { Market } from "@/types/db";

export interface TrendingMarketOptions {
  limit?: number;
  windowHours?: number;
  minViews?: number;
  algorithm?: "views" | "volume" | "views_and_volume";
}

export interface TrendingMarket {
  id: string;
  slug: string | null;
  title: string;
  category: string;
  tags: string[];
  image_url: string | null;
  closes_at: string | null;
  view_count: number;
  total_volume?: number;
  /** "views" = from view counts; "volume" = fallback by prediction volume */
  source?: "views" | "volume";
}

const DEFAULT_OPTIONS: Required<TrendingMarketOptions> = {
  limit: 4,
  windowHours: 24,
  minViews: 1,
  algorithm: "views"
};

export async function getTrendingMarkets(
  options: TrendingMarketOptions = {}
): Promise<TrendingMarket[]> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) return [];

  const windowStart = new Date();
  windowStart.setHours(windowStart.getHours() - opts.windowHours);

  // Get view counts grouped by market_id
  const { data: views, error: viewsError } = await supabase
    .from("market_views")
    .select("market_id, viewed_at")
    .gte("viewed_at", windowStart.toISOString());

  if (viewsError || !views?.length) {
    return getVolumeFallbackTrending(supabase, opts.limit);
  }

  // Aggregate views by market_id
  const viewCounts = new Map<string, number>();
  const lastViewTime = new Map<string, Date>();
  for (const view of views) {
    const marketId = view.market_id as string;
    viewCounts.set(marketId, (viewCounts.get(marketId) ?? 0) + 1);
    const viewedAt = new Date(view.viewed_at as string);
    const existing = lastViewTime.get(marketId);
    if (!existing || viewedAt > existing) {
      lastViewTime.set(marketId, viewedAt);
    }
  }

  // Filter by minViews
  const eligibleMarketIds = Array.from(viewCounts.entries())
    .filter(([ , count ]) => count >= opts.minViews)
    .map(([ id ]) => id);

  if (eligibleMarketIds.length === 0) {
    return getVolumeFallbackTrending(supabase, opts.limit);
  }

  // Fetch market details - only open markets can be trending
  const { data: markets, error: marketsError } = await supabase
    .from("markets")
    .select("id, slug, title, category, tags, image_url, closes_at, status")
    .in("id", eligibleMarketIds)
    .eq("status", "open");

  if (marketsError || !markets?.length) return [];

  // If algorithm includes volume, fetch volume data
  let volumeByMarketId: Map<string, number> | null = null;
  if (opts.algorithm === "volume" || opts.algorithm === "views_and_volume") {
    const marketIds = markets.map((m) => m.id);
    const { data: predictions } = await supabase
      .from("predictions")
      .select("market_id, stake_amount")
      .in("market_id", marketIds);

    volumeByMarketId = new Map<string, number>();
    for (const p of predictions ?? []) {
      const marketId = p.market_id as string;
      const stake = Number(p.stake_amount ?? 0);
      volumeByMarketId.set(marketId, (volumeByMarketId.get(marketId) ?? 0) + stake);
    }
  }

  // Build results with scoring
  const results: (TrendingMarket & { score: number })[] = [];
  for (const market of markets) {
    const typed = market as Market;
    const viewCount = viewCounts.get(typed.id) ?? 0;
    const lastView = lastViewTime.get(typed.id);
    
    let score = viewCount;
    if (opts.algorithm === "volume" && volumeByMarketId) {
      score = volumeByMarketId.get(typed.id) ?? 0;
    } else if (opts.algorithm === "views_and_volume" && volumeByMarketId) {
      // Hybrid: normalize both to 0-1 range and combine
      const maxViews = Math.max(...Array.from(viewCounts.values()));
      const maxVolume = Math.max(...Array.from(volumeByMarketId.values()));
      const normalizedViews = maxViews > 0 ? viewCount / maxViews : 0;
      const normalizedVolume = maxVolume > 0 ? (volumeByMarketId.get(typed.id) ?? 0) / maxVolume : 0;
      score = (normalizedViews * 0.6 + normalizedVolume * 0.4) * 1000; // Scale for sorting
    }

    // Prefer open markets (add small boost)
    const statusBoost = typed.status === "open" ? 1.1 : 1.0;
    score *= statusBoost;

    results.push({
      id: typed.id,
      slug: typed.slug ?? null,
      title: typed.title,
      category: typed.category,
      tags: typed.tags ?? [],
      image_url: typed.image_url ?? null,
      closes_at: typed.closes_at ?? null,
      view_count: viewCount,
      total_volume: volumeByMarketId?.get(typed.id),
      source: "views",
      score
    });
  }

  // Sort by score DESC, then by last view time DESC
  results.sort((a, b) => {
    if (Math.abs(a.score - b.score) > 0.01) {
      return b.score - a.score;
    }
    const aTime = lastViewTime.get(a.id)?.getTime() ?? 0;
    const bTime = lastViewTime.get(b.id)?.getTime() ?? 0;
    return bTime - aTime;
  });

  return results.slice(0, opts.limit).map(({ score, ...rest }) => rest);
}

async function getVolumeFallbackTrending(
  supabase: NonNullable<ReturnType<typeof getSupabaseServiceClientIfAvailable>>,
  limit: number
): Promise<TrendingMarket[]> {
  const { data: markets, error } = await supabase
    .from("markets")
    .select("id, slug, title, category, tags, image_url, closes_at")
    .eq("status", "open")
    .order("closes_at", { ascending: true });

  if (error || !markets?.length) return [];

  const marketIds = markets.map((m: { id: string }) => m.id);
  const { data: predictions } = await supabase
    .from("predictions")
    .select("market_id, stake_amount")
    .in("market_id", marketIds);

  const volumeByMarketId = new Map<string, number>();
  for (const p of predictions ?? []) {
    const mid = p.market_id as string;
    const stake = Number(p.stake_amount ?? 0);
    volumeByMarketId.set(mid, (volumeByMarketId.get(mid) ?? 0) + stake);
  }

  const results: (TrendingMarket & { volume: number })[] = (markets as Market[]).map((m) => ({
    id: m.id,
    slug: m.slug ?? null,
    title: m.title,
    category: m.category,
    tags: m.tags ?? [],
    image_url: m.image_url ?? null,
    closes_at: m.closes_at ?? null,
    view_count: 0,
    total_volume: volumeByMarketId.get(m.id),
    source: "volume" as const,
    volume: volumeByMarketId.get(m.id) ?? 0
  }));

  results.sort((a, b) => b.volume - a.volume);
  return results.slice(0, limit).map(({ volume, ...rest }) => rest);
}
