import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { safeNumber } from "@/lib/numberUtils";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import { getTrendingMarkets } from "@/lib/trendingMarkets";
import Link from "next/link";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import type { WithdrawalMetadata } from "@/lib/nigerian-banks";
import type { Market } from "@/types/db";
import { ActivityTrendTable, type TrendRow } from "./ActivityTrendTable";
import type {
  ActivityRow,
  MarketSummary,
  PredRow as StatsPredRow,
  StatsData,
  UserRow,
  WithdrawalRow
} from "./DashboardStatsCards";
import { CreateMarketForm } from "./CreateMarketForm";
import { DashboardSection } from "./DashboardSection";
import { RecentMarketsSection } from "./RecentMarketsSection";
import { WithdrawalActions } from "./ApproveWithdrawalButtons";
import { ToggleAdminButton } from "./ToggleAdminButton";
import { EditUserButton } from "./EditUserButton";
import { AdminExportButtons } from "./AdminExportButtons";
import { AdminPageHeader } from "./AdminPageHeader";
import { TrendingMarketsAdminView } from "./TrendingMarketsAdminView";

const DashboardStatsCards = dynamic(
  () => import("./DashboardStatsCards").then((m) => ({ default: m.DashboardStatsCards })),
  {
    loading: () => (
      <div className="card p-6">
        <div className="animate-pulse flex flex-wrap gap-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-20 w-32 rounded-lg bg-gray-100 dark:bg-gray-800" />
          ))}
        </div>
      </div>
    )
  }
);

export default async function AdminPage() {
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
    .limit(20);

  const { data: pendingWithdrawals } = await supabase
    .from("transactions")
    .select("*")
    .eq("type", "withdrawal")
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(20);

  const withdrawalUserIds = [...new Set((pendingWithdrawals ?? []).map((t) => t.user_id))];
  let walletBalanceByUser: Record<string, number> = {};
  let withdrawalUsers: { id: string; email: string | null; display_name: string | null }[] = [];
  if (withdrawalUserIds.length > 0) {
    const [walletsRes, usersRes] = await Promise.all([
      supabase.from("wallets").select("user_id, balance").in("user_id", withdrawalUserIds),
      supabase.from("users").select("id, email, display_name").in("id", withdrawalUserIds)
    ]);
    for (const w of walletsRes.data ?? []) {
      walletBalanceByUser[w.user_id] = safeNumber(w.balance, 0);
    }
    withdrawalUsers = usersRes.data ?? [];
  }
  const withdrawalUserMap = new Map(withdrawalUsers.map((u) => [u.id, u]));

  // Use service-role client so RLS does not filter; also fetch predictions for activity stats
  const adminClient = getSupabaseServiceClientIfAvailable();

  let users: { id: string; email: string | null; display_name: string | null; phone: string | null; is_admin: boolean }[] = [];
  let totalUsers: number | null = 0;
  const client = adminClient ?? supabase;
  const [usersRes, countRes] = await Promise.all([
    client
      .from("users")
      .select("id, email, display_name, phone, is_admin")
      .order("created_at", { ascending: false })
      .limit(100),
    client.from("users").select("id", { count: "exact", head: true })
  ]);
  users = usersRes.data ?? [];
  totalUsers = countRes.count;

  type PredRow = {
    id: string;
    user_id: string;
    market_id: string;
    market_outcome_id: string;
    stake_amount: number;
    potential_payout: number;
    status: string;
    created_at: string;
  };
  let predictions: PredRow[] = [];
  if (adminClient) {
    const { data } = await adminClient
      .from("predictions")
      .select("id, user_id, market_id, market_outcome_id, stake_amount, potential_payout, status, created_at")
      .limit(5000);
    predictions = (data ?? []) as PredRow[];
  }

  const amountTraded = predictions.reduce((s, p) => s + safeNumber(p.stake_amount, 0), 0);
  const wonPreds = predictions.filter((p) => p.status === "won");
  const lostPreds = predictions.filter((p) => p.status === "lost");
  const pendingPreds = predictions.filter((p) => p.status === "pending");
  const totalWinsCount = wonPreds.length;
  const totalLossesCount = lostPreds.length;
  const totalPendingCount = pendingPreds.length;
  const totalWinsPayout = wonPreds.reduce((s, p) => s + safeNumber(p.potential_payout, 0), 0);
  const totalLossesStake = lostPreds.reduce((s, p) => s + safeNumber(p.stake_amount, 0), 0);

  const activityByUser = new Map<
    string,
    { staked: number; won: number; lost: number; pending: number; payoutWon: number }
  >();
  for (const p of predictions) {
    const cur = activityByUser.get(p.user_id) ?? {
      staked: 0,
      won: 0,
      lost: 0,
      pending: 0,
      payoutWon: 0
    };
    cur.staked += safeNumber(p.stake_amount, 0);
    if (p.status === "won") {
      cur.won += 1;
      cur.payoutWon += safeNumber(p.potential_payout, 0);
    } else if (p.status === "lost") cur.lost += 1;
    else if (p.status === "pending") cur.pending += 1;
    activityByUser.set(p.user_id, cur);
  }

  const now = new Date();
  const days14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (13 - i));
    d.setHours(0, 0, 0, 0);
    return d.toISOString().slice(0, 10);
  });
  const byDay = new Map<string, { count: number; volume: number; new_users: number; views: number }>();
  days14.forEach((day) => byDay.set(day, { count: 0, volume: 0, new_users: 0, views: 0 }));
  predictions.forEach((p) => {
    const day = p.created_at.slice(0, 10);
    if (byDay.has(day)) {
      const cur = byDay.get(day)!;
      cur.count += 1;
      cur.volume += safeNumber(p.stake_amount, 0);
      byDay.set(day, cur);
    }
  });

  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);
  const fourteenDaysAgoIso = fourteenDaysAgo.toISOString();

  if (client) {
    const [usersCreatedRes, viewsRes] = await Promise.all([
      client.from("users").select("id, created_at").gte("created_at", fourteenDaysAgoIso),
      (async () => {
        try {
          return await client.from("market_views").select("viewed_at").gte("viewed_at", fourteenDaysAgoIso);
        } catch {
          return { data: [] as { viewed_at: string }[] };
        }
      })()
    ]);
    (usersCreatedRes?.data ?? []).forEach((u: { created_at: string }) => {
      const day = u.created_at.slice(0, 10);
      if (byDay.has(day)) {
        byDay.get(day)!.new_users += 1;
      }
    });
    (viewsRes?.data ?? []).forEach((v: { viewed_at: string }) => {
      const day = v.viewed_at.slice(0, 10);
      if (byDay.has(day)) {
        byDay.get(day)!.views += 1;
      }
    });
  }

  const trendRows: TrendRow[] = days14.map((day) => {
    const row = byDay.get(day)!;
    return {
      day,
      count: row.count,
      volume: row.volume,
      new_users: row.new_users,
      views: row.views
    };
  });

  let predictionsByDay: Record<string, { id: string; userLabel: string; marketTitle: string; outcomeLabel: string; stake_amount: number; created_at: string }[]> = {};
  if (adminClient && predictions.length > 0) {
    const marketIds = [...new Set(predictions.map((p) => p.market_id))];
    const outcomeIds = [...new Set(predictions.map((p) => p.market_outcome_id))];
    const [marketsData, outcomesData] = await Promise.all([
      adminClient.from("markets").select("id, title").in("id", marketIds),
      adminClient.from("market_outcomes").select("id, label").in("id", outcomeIds)
    ]);
    const marketMap = new Map((marketsData?.data ?? []).map((m: { id: string; title: string }) => [m.id, m.title]));
    const outcomeMap = new Map((outcomesData?.data ?? []).map((o: { id: string; label: string }) => [o.id, o.label]));
    const userMap = new Map(users.map((u) => [u.id, u.display_name || u.email || u.id.slice(0, 8)]));
    predictions.forEach((p) => {
      const day = p.created_at.slice(0, 10);
      if (!predictionsByDay[day]) predictionsByDay[day] = [];
      predictionsByDay[day].push({
        id: p.id,
        userLabel: userMap.get(p.user_id) ?? p.user_id.slice(0, 8),
        marketTitle: marketMap.get(p.market_id) ?? "—",
        outcomeLabel: outcomeMap.get(p.market_outcome_id) ?? "—",
        stake_amount: safeNumber(p.stake_amount, 0),
        created_at: p.created_at
      });
    });
  }

  const { count: totalMarkets } = await supabase
    .from("markets")
    .select("id", { count: "exact", head: true });

  const { data: volumeRows } = await supabase
    .from("transactions")
    .select("amount")
    .eq("type", "deposit")
    .eq("status", "success");

  const totalVolume =
    volumeRows?.reduce(
      (sum, row: { amount?: number }) => sum + safeNumber(row?.amount, 0),
      0
    ) ?? 0;

  const { data: settingsRows } = await supabase
    .from("site_settings")
    .select("key, value");

  const getSetting = (key: string) =>
    settingsRows?.find((s) => s.key === key)?.value as
      | { value?: unknown }
      | undefined;

  const maintenanceMode =
    (getSetting("maintenance_mode")?.value as boolean | undefined) ?? false;
  const heroHeadline =
    (getSetting("marketing_hero_headline")?.value as string | undefined) ??
    "Turn Naija news into winning predictions.";
  const heroSubheadline =
    (getSetting("marketing_hero_subheadline")?.value as string | undefined) ??
    "Just like searching Google, start by typing what you're curious about. We surface real Nigerian markets, live odds, and community sentiment so you can act before everybody else.";
  const siteName = (getSetting("site_name")?.value as string | undefined) ?? "Naija Predict";
  const footerTagline =
    (getSetting("footer_tagline")?.value as string | undefined) ?? "";
  const metaDescription = (getSetting("meta_description")?.value as string | undefined) ?? "";
  const allowSignups = (getSetting("allow_signups")?.value as boolean | undefined) ?? true;
  const primaryColor = (getSetting("primary_color")?.value as string | null | undefined) ?? null;
  const trendingMarkets = (getSetting("trending_markets") as {
    enabled?: boolean;
    limit?: number;
    window_hours?: number;
    min_views?: number;
    algorithm?: "views" | "volume" | "views_and_volume";
  } | undefined) ?? {
    enabled: true,
    limit: 4,
    window_hours: 24,
    min_views: 3,
    algorithm: "views" as const
  };
  const newsIntegration = (getSetting("news_integration") as {
    enabled?: boolean;
    provider?: "third_party_api" | "custom_scraper";
    allowed_domains?: string[];
    max_articles_per_market?: number;
    ttl_minutes?: number;
  } | undefined) ?? {
    enabled: true,
    provider: "third_party_api" as const,
    max_articles_per_market: 5,
    ttl_minutes: 15,
    allowed_domains: []
  };

  const pendingCount = pendingWithdrawals?.length ?? 0;
  const hasTrendData = trendRows.some(
    (r) => r.count > 0 || r.volume > 0 || r.new_users > 0 || r.views > 0
  );

  // Build data for DashboardStatsCards (clickable cards + detail panel)
  const marketMapForLabels = new Map((markets ?? []).map((m) => [m.id, m]));
  const predictionsWithLabels: StatsPredRow[] = predictions.map((p) => {
    const m = marketMapForLabels.get(p.market_id);
    const u = users.find((x) => x.id === p.user_id);
    return {
      id: p.id,
      user_id: p.user_id,
      market_id: p.market_id,
      userLabel: u?.display_name || u?.email || p.user_id.slice(0, 8),
      marketTitle: m?.title ?? "—",
      outcomeLabel: "—",
      stake_amount: Number(p.stake_amount),
      potential_payout: safeNumber(p.potential_payout, 0),
      status: p.status,
      created_at: p.created_at
    };
  });
  const byMarket = new Map<string, { count: number; volume: number }>();
  predictions.forEach((p) => {
    const cur = byMarket.get(p.market_id) ?? { count: 0, volume: 0 };
    cur.count += 1;
    cur.volume += safeNumber(p.stake_amount, 0);
    byMarket.set(p.market_id, cur);
  });
  const marketSummaries: MarketSummary[] = (markets ?? []).map((m) => {
    const agg = byMarket.get(m.id) ?? { count: 0, volume: 0 };
    return {
      id: m.id,
      title: m.title,
      status: m.status,
      predictionCount: agg.count,
      volume: agg.volume
    };
  });
  const activityByUserArray: ActivityRow[] = Array.from(activityByUser.entries()).map(
    ([userId, a]) => ({
      userId,
      staked: a.staked,
      won: a.won,
      lost: a.lost,
      pending: a.pending,
      payoutWon: a.payoutWon
    })
  );
  const withdrawalUserMapObj = Object.fromEntries(withdrawalUserMap);
  const statsData: StatsData = {
    totalUsers: totalUsers ?? 0,
    totalMarkets: totalMarkets ?? 0,
    amountTraded,
    totalWinsCount,
    totalLossesCount,
    totalPendingCount,
    totalWinsPayout,
    totalLossesStake,
    totalVolume,
    pendingCount
  };
  const usersForStats: UserRow[] = users.map((u) => ({
    id: u.id,
    email: u.email,
    display_name: u.display_name,
    phone: u.phone,
    is_admin: u.is_admin
  }));
  const pendingWithdrawalsForStats: WithdrawalRow[] = (pendingWithdrawals ?? []).map((t) => ({
    id: t.id,
    user_id: t.user_id,
    amount: t.amount,
    created_at: t.created_at
  }));

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Admin dashboard"
        caption="Monitor markets, manage cash flows, and control key site settings from a single place."
        actions={
          <>
            <AdminExportButtons />
            {maintenanceMode && (
              <span className="inline-flex items-center rounded-full bg-red-50 px-3 py-1 text-[11px] font-medium text-red-700 ring-1 ring-red-200 dark:bg-red-900/30 dark:text-red-300 dark:ring-red-800">
                Maintenance mode is active
              </span>
            )}
          </>
        }
      />

      <DashboardStatsCards
        stats={statsData}
        users={usersForStats}
        markets={(markets ?? []) as Market[]}
        predictions={predictionsWithLabels}
        pendingWithdrawals={pendingWithdrawalsForStats}
        activityByUser={activityByUserArray}
        withdrawalUserMap={withdrawalUserMapObj}
        walletBalanceByUser={walletBalanceByUser}
        marketSummaries={marketSummaries}
      />

      <div className="card">
        <div className="border-b border-gray-200 px-5 py-3 dark:border-gray-700">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Sections</h2>
        </div>
        <div className="px-5 pb-5 pt-0">
          {hasTrendData && (
            <DashboardSection title="Activity trend (last 14 days)" defaultOpen={false}>
              <ActivityTrendTable trendRows={trendRows} predictionsByDay={predictionsByDay} />
            </DashboardSection>
          )}

          <DashboardSection
            title="Recent markets"
            count={markets?.length ?? 0}
            action={
              <Link href="/admin/markets" className="text-xs font-medium text-primary hover:underline">
                View all
              </Link>
            }
            defaultOpen={false}
          >
            <RecentMarketsSection markets={(markets ?? []) as Market[]} />
          </DashboardSection>

          <DashboardSection
            title="Pending withdrawals"
            count={pendingCount}
            defaultOpen={pendingCount > 0}
          >
            <table className="admin-table admin-table-streamlined w-full text-left">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Amount</th>
                  <th>Balance</th>
                  <th>Bank</th>
                  <th>Account number</th>
                  <th>Account name</th>
                  <th>Requested</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingWithdrawals && pendingWithdrawals.length > 0 ? (
                  pendingWithdrawals.map((t) => {
                    const u = withdrawalUserMap.get(t.user_id);
                    const balance = walletBalanceByUser[t.user_id] ?? 0;
                    const meta = (t.metadata as WithdrawalMetadata) ?? {};
                    const hasStructured =
                      meta &&
                      "account_number" in meta &&
                      typeof (meta as { account_number?: string }).account_number === "string";
                    const bankDisplay = hasStructured
                      ? (meta as { bank_name?: string }).bank_name
                      : (meta as { bank_account?: string }).bank_account;
                    const accountNumberDisplay = hasStructured ? (meta as { account_number?: string }).account_number : undefined;
                    const accountNameDisplay = hasStructured ? (meta as { account_name?: string }).account_name : undefined;
                    return (
                      <tr key={t.id}>
                        <td className="dark:text-gray-300">
                          {u?.email ?? u?.display_name ?? t.user_id.slice(0, 8)}
                        </td>
                        <td className="font-medium">
                          ₦{(t.amount / 100).toLocaleString("en-NG")}
                        </td>
                        <td>₦{(balance / 100).toLocaleString("en-NG")}</td>
                        <td className="max-w-[140px] truncate text-gray-600 dark:text-gray-400" title={bankDisplay ?? undefined}>
                          {bankDisplay ?? "—"}
                        </td>
                        <td className="font-mono text-gray-600 dark:text-gray-400">
                          {accountNumberDisplay ?? "—"}
                        </td>
                        <td className="max-w-[120px] truncate text-gray-600 dark:text-gray-400" title={accountNameDisplay ?? undefined}>
                          {accountNameDisplay ?? "—"}
                        </td>
                        <td className="text-gray-500 dark:text-gray-400">
                          {new Date(t.created_at).toLocaleString("en-NG")}
                        </td>
                        <td>
                          <WithdrawalActions transactionId={t.id} />
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-500 dark:text-gray-400">
                      No pending withdrawals.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </DashboardSection>

          {/* Trending Markets View */}
          <DashboardSection title="Trending markets (by views)" defaultOpen={false}>
            <TrendingMarketsAdminView />
          </DashboardSection>

          <DashboardSection
            title="Users & activity"
            count={users?.length ?? 0}
            action={
              <Link href="/admin/users" className="text-xs font-medium text-primary hover:underline">
                View all
              </Link>
            }
            defaultOpen={false}
          >
            <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
              Per-user spend, wins, losses, and pending (last 5,000 predictions).
            </p>
            <div className="overflow-x-auto">
              <table className="admin-table admin-table-streamlined w-full min-w-[720px] text-left">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Display name</th>
                    <th className="text-right">Staked (₦)</th>
                    <th className="text-right">Won</th>
                    <th className="text-right">Lost</th>
                    <th className="text-right">Pending</th>
                    <th>Admin</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users && users.length > 0 ? (
                    users.map((u) => {
                      const act = activityByUser.get(u.id);
                      return (
                        <tr key={u.id}>
                          <td className="dark:text-gray-300">{u.email}</td>
                          <td>{u.display_name ?? "-"}</td>
                          <td className="text-right font-medium">
                            {act ? `₦${(act.staked / 100).toLocaleString("en-NG")}` : "0"}
                          </td>
                          <td className="text-right text-green-600 dark:text-green-400">{act?.won ?? 0}</td>
                          <td className="text-right text-red-600 dark:text-red-400">{act?.lost ?? 0}</td>
                          <td className="text-right text-gray-600 dark:text-gray-400">{act?.pending ?? 0}</td>
                          <td>{u.is_admin ? "Yes" : "No"}</td>
                          <td>
                            <div className="flex flex-wrap items-center gap-1">
                              <EditUserButton
                                userId={u.id}
                                email={u.email}
                                displayName={u.display_name}
                                phone={u.phone}
                              />
                              <ToggleAdminButton userId={u.id} isAdmin={u.is_admin} />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-gray-500 dark:text-gray-400">
                        No users yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </DashboardSection>

          <DashboardSection
            title="Create market"
            action={
              <Link href="/admin/settings" className="text-xs font-medium text-primary hover:underline">
                Site settings
              </Link>
            }
            defaultOpen={false}
          >
            <div className="rounded-lg bg-gray-50/80 p-4 dark:bg-gray-800/50">
              <CreateMarketForm />
            </div>
          </DashboardSection>
        </div>
      </div>
    </div>
  );
}

