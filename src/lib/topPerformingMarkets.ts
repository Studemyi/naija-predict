import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import { computeRatioPct } from "@/lib/ratioPct";

export interface TopMarketOutcome {
  label: string;
  volume: number;
  pct: number;
}

export interface TopMarket {
  id: string;
  slug: string | null;
  title: string;
  volume: number;
  category: string;
  image_url: string | null;
  closes_at: string | null;
  outcomes: TopMarketOutcome[];
}

export async function getTopPerformingMarkets(limit = 5): Promise<TopMarket[]> {
  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) return [];

  const { data: markets, error: marketsError } = await supabase
    .from("markets")
    .select("id, slug, title, category, image_url, closes_at")
    .eq("status", "open");

  if (marketsError || !markets?.length) return [];

  const marketIds = markets.map((m: { id: string }) => m.id);
  const marketMap = new Map(
    markets.map(
      (m: {
        id: string;
        slug: string | null;
        title: string;
        category: string;
        image_url: string | null;
        closes_at: string | null;
      }) => [m.id, m]
    )
  );

  const [outcomesRes, predRes] = await Promise.all([
    supabase
      .from("market_outcomes")
      .select("id, market_id, label, odds")
      .in("market_id", marketIds)
      .order("created_at", { ascending: true }),
    supabase
      .from("predictions")
      .select("market_id, market_outcome_id, stake_amount")
      .in("market_id", marketIds)
  ]);

  if (outcomesRes.error) return [];
  const outcomes = outcomesRes.data ?? [];

  const outcomesByMarketId = new Map<string, { id: string; label: string; odds: number }[]>();
  for (const o of outcomes) {
    const typed = o as { id: string; market_id: string; label: string; odds: number };
    const list = outcomesByMarketId.get(typed.market_id) ?? [];
    list.push({ id: typed.id, label: typed.label, odds: Number(typed.odds) || 1 });
    outcomesByMarketId.set(typed.market_id, list);
  }

  const volumeByMarketOutcome = new Map<string, number>();
  for (const p of predRes.data ?? []) {
    const typed = p as { market_id: string; market_outcome_id: string; stake_amount: number };
    const key = `${typed.market_id}:${typed.market_outcome_id}`;
    const vol = Number(typed.stake_amount ?? 0);
    volumeByMarketOutcome.set(key, (volumeByMarketOutcome.get(key) ?? 0) + vol);
  }

  const totalVolumeByMarketId = new Map<string, number>();
  for (const mid of marketIds) {
    const marketOutcomes = outcomesByMarketId.get(mid) ?? [];
    let total = 0;
    for (const o of marketOutcomes) {
      total += volumeByMarketOutcome.get(`${mid}:${o.id}`) ?? 0;
    }
    totalVolumeByMarketId.set(mid, total);
  }

  function buildOutcomes(marketId: string): TopMarketOutcome[] {
    const marketOutcomes = outcomesByMarketId.get(marketId) ?? [];
    const byLabel = new Map<string, number>();
    for (const o of marketOutcomes) {
      const vol = volumeByMarketOutcome.get(`${marketId}:${o.id}`) ?? 0;
      const norm = o.label.trim().toUpperCase();
      byLabel.set(norm, (byLabel.get(norm) ?? 0) + vol);
    }
    const volumeInput = [...byLabel.entries()].map(([label, volume]) => ({ label, volume }));
    const ratioPct = computeRatioPct(volumeInput, marketOutcomes);
    if (!ratioPct || ratioPct.length < 2) return [];
    return ratioPct.map(({ label, pct }) => ({
      label,
      volume: byLabel.get(label) ?? 0,
      pct
    }));
  }

  return marketIds
    .map((id) => {
      const m = marketMap.get(id);
      if (!m) return null;
      return {
        id: m.id,
        slug: m.slug,
        title: m.title,
        category: m.category,
        volume: totalVolumeByMarketId.get(id) ?? 0,
        image_url: m.image_url ?? null,
        closes_at: m.closes_at ?? null,
        outcomes: buildOutcomes(id)
      };
    })
    .filter((x): x is TopMarket => x !== null)
    .sort((a, b) => b.volume - a.volume)
    .slice(0, limit);
}
