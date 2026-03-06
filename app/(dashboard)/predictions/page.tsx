import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import type { Prediction, Market, MarketOutcome } from "@/types/db";
import { PredictionsTableByStatus } from "@/components/predictions/PredictionsTableByStatus";

export default async function PredictionsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: appUser } = await supabase
    .from("users")
    .select("id")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();
  if (!appUser) return null;

  const { data: predictions } = await supabase
    .from("predictions")
    .select("*")
    .eq("user_id", appUser.id)
    .order("created_at", { ascending: false });

  const list = (predictions ?? []) as Prediction[];
  const marketIds = [...new Set(list.map((p) => p.market_id))];
  const outcomeIds = [...new Set(list.map((p) => p.market_outcome_id))];

  let markets: Record<string, Market> = {};
  let outcomes: Record<string, MarketOutcome> = {};
  if (marketIds.length > 0) {
    const { data: marketsData } = await supabase
      .from("markets")
      .select("*")
      .in("id", marketIds);
    for (const m of marketsData ?? []) {
      markets[(m as Market).id] = m as Market;
    }
  }
  if (outcomeIds.length > 0) {
    const { data: outcomesData } = await supabase
      .from("market_outcomes")
      .select("*")
      .in("id", outcomeIds);
    for (const o of outcomesData ?? []) {
      outcomes[(o as MarketOutcome).id] = o as MarketOutcome;
    }
  }

  return (
    <div className="section">
      <header className="space-y-2">
        <h1 className="heading-page">My predictions</h1>
        <p className="lead">Track your prediction history and results.</p>
      </header>

      {list.length === 0 ? (
        <div className="card rounded-xl border-dashed py-12 text-center">
          <p className="body font-medium">No predictions yet.</p>
          <p className="mt-1 body">
            <Link href="/markets" className="font-medium text-primary hover:underline">
              Browse markets
            </Link>{" "}
            to place your first prediction.
          </p>
        </div>
      ) : (
        <PredictionsTableByStatus predictions={list} markets={markets} outcomes={outcomes} />
      )}
    </div>
  );
}
