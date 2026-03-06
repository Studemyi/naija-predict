import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { redirect } from "next/navigation";
import type { Market, MarketOutcome } from "@/types/db";
import type { PredictionRow } from "./EditMarketModal";
import { AdminPageHeader } from "../AdminPageHeader";
import { MarketsCardGrid } from "./MarketsCardGrid";

export default async function AdminMarketsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("is_admin")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!profile?.is_admin) {
    redirect("/markets");
  }

  const { data: markets } = await supabase
    .from("markets")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  const typedMarkets = (markets ?? []) as Market[];
  const marketIds = typedMarkets.map((m) => m.id);

  let outcomesByMarket: Record<string, MarketOutcome[]> = {};
  let predictionCountByMarket: Record<string, number> = {};
  let predictionsByMarket: Record<string, PredictionRow[]> = {};

  if (marketIds.length > 0) {
    const [outcomesRes, predictionsRes] = await Promise.all([
      supabase
        .from("market_outcomes")
        .select("*")
        .in("market_id", marketIds)
        .order("created_at", { ascending: true }),
      supabase
        .from("predictions")
        .select("*")
        .in("market_id", marketIds)
        .order("created_at", { ascending: false })
        .limit(500)
    ]);

    const typedOutcomes = (outcomesRes.data ?? []) as MarketOutcome[];
    outcomesByMarket = typedOutcomes.reduce(
      (acc, o) => {
        if (!acc[o.market_id]) acc[o.market_id] = [];
        acc[o.market_id].push(o);
        return acc;
      },
      {} as Record<string, MarketOutcome[]>
    );

    const predictions = predictionsRes.data ?? [];
    const userIds = [...new Set(predictions.map((p: { user_id: string }) => p.user_id))];
    const outcomeIds = [...new Set(predictions.map((p: { market_outcome_id: string }) => p.market_outcome_id))];

    let users: { id: string; email: string | null; display_name: string | null }[] = [];
    let outcomes: MarketOutcome[] = [];
    if (userIds.length > 0) {
      const { data: usersData } = await supabase
        .from("users")
        .select("id, email, display_name")
        .in("id", userIds);
      users = usersData ?? [];
    }
    if (outcomeIds.length > 0) {
      const { data: outcomesData } = await supabase
        .from("market_outcomes")
        .select("*")
        .in("id", outcomeIds);
      outcomes = (outcomesData ?? []) as MarketOutcome[];
    }

    const userMap = new Map(users.map((u) => [u.id, u]));
    const outcomeMap = new Map(outcomes.map((o) => [o.id, o]));
    const marketMap = new Map(typedMarkets.map((m) => [m.id, m]));

    const rows: PredictionRow[] = predictions.map((p: {
      id: string;
      user_id: string;
      market_id: string;
      market_outcome_id: string;
      stake_amount: number;
      potential_payout: number;
      status: string;
      created_at: string;
    }) => {
      const u = userMap.get(p.user_id);
      const o = outcomeMap.get(p.market_outcome_id);
      const m = marketMap.get(p.market_id);
      return {
        id: p.id,
        user_id: p.user_id,
        userLabel: u?.display_name || u?.email || p.user_id.slice(0, 8),
        market_id: p.market_id,
        marketTitle: m?.title ?? "—",
        outcomeLabel: o?.label ?? "—",
        stake_amount: Number(p.stake_amount),
        potential_payout: Number(p.potential_payout),
        status: p.status,
        created_at: p.created_at
      };
    });

    rows.forEach((r) => {
      if (!predictionsByMarket[r.market_id]) predictionsByMarket[r.market_id] = [];
      predictionsByMarket[r.market_id].push(r);
    });

    // Single query to get counts per market (avoid N+1)
    const { data: countRows } = await supabase
      .from("predictions")
      .select("market_id")
      .in("market_id", marketIds);

    const countByMarket = (countRows ?? []).reduce<Record<string, number>>((acc, row) => {
      acc[row.market_id] = (acc[row.market_id] ?? 0) + 1;
      return acc;
    }, {});
    marketIds.forEach((mid) => {
      predictionCountByMarket[mid] = countByMarket[mid] ?? 0;
    });
  }

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Markets"
        caption="Create and edit markets, manage outcomes, settle or void, and view predictions per market."
      />

      <MarketsCardGrid
        markets={typedMarkets}
        outcomesByMarket={outcomesByMarket}
        predictionCountByMarket={predictionCountByMarket}
        predictionsByMarket={predictionsByMarket}
      />
    </div>
  );
}
