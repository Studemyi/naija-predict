import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { safeNumber } from "@/lib/numberUtils";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "../AdminPageHeader";
import { FinancialsTabs } from "./FinancialsTabs";
import type { WithdrawalMetadata } from "@/lib/nigerian-banks";

const WITHDRAWALS_LIMIT = 100;
const DEPOSITS_LIMIT = 100;

export default async function AdminFinancialsPage() {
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

  const client = getSupabaseServiceClientIfAvailable() ?? supabase;

  const [
    pendingRes,
    allWithdrawalsRes,
    depositsRes,
    volumeRes,
    withdrawalsSumRes,
    predictionsRes
  ] = await Promise.all([
    client
      .from("transactions")
      .select("*")
      .eq("type", "withdrawal")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("transactions")
      .select("id, user_id, type, status, amount, created_at")
      .eq("type", "withdrawal")
      .order("created_at", { ascending: false })
      .limit(WITHDRAWALS_LIMIT),
    client
      .from("transactions")
      .select("id, user_id, type, status, amount, created_at")
      .eq("type", "deposit")
      .eq("status", "success")
      .order("created_at", { ascending: false })
      .limit(DEPOSITS_LIMIT),
    client
      .from("transactions")
      .select("amount")
      .eq("type", "deposit")
      .eq("status", "success"),
    client
      .from("transactions")
      .select("amount")
      .eq("type", "withdrawal")
      .eq("status", "success"),
    client
      .from("predictions")
      .select("stake_amount, potential_payout, status")
  ]);

  const pendingWithdrawals = (pendingRes?.data ?? []) as {
    id: string;
    user_id: string;
    type: string;
    status: string;
    amount: number;
    created_at: string;
    metadata?: WithdrawalMetadata | Record<string, unknown>;
  }[];

  const withdrawalUserIds = [...new Set(pendingWithdrawals.map((t) => t.user_id))];
  let walletBalanceByUser: Record<string, number> = {};
  let withdrawalUserMap: Record<string, { email: string | null; display_name: string | null }> = {};

  if (withdrawalUserIds.length > 0) {
    const [walletsRes, usersRes] = await Promise.all([
      client.from("wallets").select("user_id, balance").in("user_id", withdrawalUserIds),
      client.from("users").select("id, email, display_name").in("id", withdrawalUserIds)
    ]);
    for (const w of walletsRes?.data ?? []) {
      walletBalanceByUser[(w as { user_id: string; balance: number }).user_id] = safeNumber((w as { balance: number }).balance, 0);
    }
    const users = (usersRes?.data ?? []) as { id: string; email: string | null; display_name: string | null }[];
    withdrawalUserMap = Object.fromEntries(users.map((u) => [u.id, { email: u.email, display_name: u.display_name }]));
  }

  const allWithdrawals = (allWithdrawalsRes?.data ?? []) as {
    id: string;
    user_id: string;
    type: string;
    status: string;
    amount: number;
    created_at: string;
  }[];

  const deposits = (depositsRes?.data ?? []) as {
    id: string;
    user_id: string;
    type: string;
    status: string;
    amount: number;
    created_at: string;
  }[];

  const totalDeposits = (volumeRes?.data ?? []).reduce(
    (sum: number, row: { amount?: number }) => sum + safeNumber(row?.amount, 0),
    0
  );

  const totalWithdrawals = (withdrawalsSumRes?.data ?? []).reduce(
    (sum: number, row: { amount?: number }) => sum + safeNumber(row?.amount, 0),
    0
  );

  const predictions = (predictionsRes?.data ?? []) as {
    stake_amount: number;
    potential_payout: number;
    status: string;
  }[];

  const totalStakes = predictions.reduce((s, p) => s + safeNumber(p.stake_amount, 0), 0);
  const totalPayouts = predictions
    .filter((p) => p.status === "won")
    .reduce((s, p) => s + safeNumber(p.potential_payout, 0), 0);

  const pendingWithRows = pendingWithdrawals.map((t) => {
    const u = withdrawalUserMap[t.user_id];
    const label = u?.email ?? u?.display_name;
    return { ...t, userLabel: label ?? undefined };
  });

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Financials"
        caption="Pending withdrawals, all withdrawals, deposits, and platform summary."
      />
      <FinancialsTabs
        pendingWithdrawals={pendingWithRows}
        withdrawalUserMap={withdrawalUserMap}
        walletBalanceByUser={walletBalanceByUser}
        allWithdrawals={allWithdrawals}
        deposits={deposits}
        summary={{
          totalDeposits,
          totalWithdrawals,
          totalStakes,
          totalPayouts
        }}
      />
    </div>
  );
}
