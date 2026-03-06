import { cache } from "react";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";

export type HomeStats = {
  predCount: number;
  amountTradedKobo: number;
  categories: string[];
};

const MAX_PREDICTIONS_FOR_SUM = 5000;

async function getHomeStatsUncached(): Promise<HomeStats> {
  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) {
    return { predCount: 0, amountTradedKobo: 0, categories: [] };
  }

  const [countRes, sumRes, categoriesRes] = await Promise.all([
    supabase.from("predictions").select("id", { count: "exact", head: true }),
    supabase
      .from("predictions")
      .select("stake_amount")
      .order("created_at", { ascending: false })
      .limit(MAX_PREDICTIONS_FOR_SUM),
    supabase.from("markets").select("category").eq("status", "open")
  ]);

  const predCount = countRes.count ?? 0;
  const rows = sumRes.data ?? [];
  const amountTradedKobo = rows.reduce(
    (s: number, r: { stake_amount?: number }) => s + Number(r.stake_amount ?? 0),
    0
  );
  const categories = [
    ...new Set((categoriesRes.data ?? []).map((m: { category: string }) => m.category))
  ].slice(0, 5);

  return { predCount, amountTradedKobo, categories };
}

/** Cached per-request for marketing homepage. */
export const getHomeStats = cache(getHomeStatsUncached);
