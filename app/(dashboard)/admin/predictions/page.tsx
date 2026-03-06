import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "../AdminPageHeader";
import { AdminTableSkeleton } from "../AdminTableSkeleton";
import type { PredictionRow } from "./AdminPredictionsTable";

const AdminPredictionsTable = dynamic(
  () => import("./AdminPredictionsTable").then((m) => ({ default: m.AdminPredictionsTable })),
  { loading: () => <AdminTableSkeleton /> }
);

const PREDICTIONS_LIMIT = 2000;

export default async function AdminPredictionsPage() {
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

  const adminClient = getSupabaseServiceClientIfAvailable();

  if (!adminClient) {
    return (
      <div className="admin-page">
        <AdminPageHeader
          title="Predictions"
          caption="View and filter predictions. Void single or bulk-refund pending predictions."
        />
        <p className="body text-gray-500">Service client unavailable. Cannot load predictions.</p>
      </div>
    );
  }

  const { data: predictions } = await adminClient
    .from("predictions")
    .select("id, user_id, market_id, market_outcome_id, stake_amount, potential_payout, status, created_at")
    .order("created_at", { ascending: false })
    .limit(PREDICTIONS_LIMIT);

  const predList = (predictions ?? []) as {
    id: string;
    user_id: string;
    market_id: string;
    market_outcome_id: string;
    stake_amount: number;
    potential_payout: number;
    status: string;
    created_at: string;
  }[];

  const marketIds = [...new Set(predList.map((p) => p.market_id))];
  const userIds = [...new Set(predList.map((p) => p.user_id))];
  const outcomeIds = [...new Set(predList.map((p) => p.market_outcome_id))];

  const [marketsRes, usersRes, outcomesRes] = await Promise.all([
    marketIds.length > 0
      ? adminClient.from("markets").select("id, title").in("id", marketIds)
      : Promise.resolve({ data: [] }),
    userIds.length > 0
      ? adminClient.from("users").select("id, email, display_name").in("id", userIds)
      : Promise.resolve({ data: [] }),
    outcomeIds.length > 0
      ? adminClient.from("market_outcomes").select("id, label").in("id", outcomeIds)
      : Promise.resolve({ data: [] })
  ]);

  const marketMap = new Map(
    (marketsRes.data ?? []).map((m: { id: string; title: string }) => [m.id, m])
  );
  const userMap = new Map(
    (usersRes.data ?? []).map((u: { id: string; email: string | null; display_name: string | null }) => [
      u.id,
      u.display_name || u.email || u.id.slice(0, 8)
    ])
  );
  const outcomeMap = new Map(
    (outcomesRes.data ?? []).map((o: { id: string; label: string }) => [o.id, o.label])
  );

  const rows: PredictionRow[] = predList.map((p) => ({
    id: p.id,
    user_id: p.user_id,
    userLabel: userMap.get(p.user_id) ?? p.user_id.slice(0, 8),
    market_id: p.market_id,
    marketTitle: marketMap.get(p.market_id)?.title ?? "—",
    outcomeLabel: outcomeMap.get(p.market_outcome_id) ?? "—",
    stake_amount: Number(p.stake_amount),
    potential_payout: Number(p.potential_payout),
    status: p.status,
    created_at: p.created_at
  }));

  const markets = Array.from(marketMap.entries()).map(([id, m]) => ({ id, title: m.title }));
  const userIdsForFilter = Array.from(userMap.entries()).map(([id, label]) => ({ id, label }));

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Predictions"
        caption="View and filter predictions. Void single or bulk-refund pending predictions."
      />
      <AdminPredictionsTable rows={rows} markets={markets} userIds={userIdsForFilter} />
      {predList.length >= PREDICTIONS_LIMIT && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Showing the most recent {PREDICTIONS_LIMIT} predictions. Use filters to narrow results.
        </p>
      )}
    </div>
  );
}
