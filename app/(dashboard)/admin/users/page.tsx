import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { safeNumber } from "@/lib/numberUtils";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "../AdminPageHeader";
import { AdminUsersTable } from "./AdminUsersTable";

export default async function AdminUsersPage() {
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
  const client = adminClient ?? supabase;

  const [usersRes, countRes, predictionsRes, kycRes] = await Promise.all([
    client
      .from("users")
      .select("id, email, display_name, phone, is_admin, created_at, suspended_at")
      .order("created_at", { ascending: false })
      .limit(200),
    client.from("users").select("id", { count: "exact", head: true }),
    adminClient
      ? adminClient
          .from("predictions")
          .select("user_id, stake_amount, potential_payout, status")
          .limit(10000)
      : Promise.resolve({ data: [] }),
    client.from("user_kyc").select("user_id, status")
  ]);

  const users = (usersRes?.data ?? []) as {
    id: string;
    email: string | null;
    display_name: string | null;
    phone: string | null;
    is_admin: boolean;
    created_at: string;
    suspended_at: string | null;
  }[];
  const kycByUser = new Map(
    (kycRes?.data ?? []).map((k: { user_id: string; status: string }) => [k.user_id, k.status])
  );
  const totalUsers = countRes?.count ?? 0;
  type PredRow = { user_id: string; stake_amount: number; potential_payout: number; status: string };
  const predictions = (predictionsRes?.data ?? []) as PredRow[];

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

  const kycByUserObj = Object.fromEntries(kycByUser);
  const activityByUserObj = Object.fromEntries(activityByUser);

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Users"
        caption="View and manage user accounts, edit profiles, and assign admin roles."
        secondary={
          <p className="caption">
            Total: {totalUsers.toLocaleString("en-NG")} users (showing last 200)
          </p>
        }
      />

      <AdminUsersTable
        users={users}
        kycByUser={kycByUserObj}
        activityByUser={activityByUserObj}
      />
    </div>
  );
}
