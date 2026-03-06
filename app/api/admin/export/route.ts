import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";
import { createSupabaseServiceClient } from "@/lib/supabaseService";

type ExportType = "users" | "activity" | "financial";

function escapeCsvField(value: unknown): string {
  if (value == null) return "";
  const s = String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") as ExportType | null;

  if (!type || !["users", "activity", "financial"].includes(type)) {
    return NextResponse.json(
      { error: "Invalid type. Use users, activity, or financial." },
      { status: 400 }
    );
  }

  const supabase = createSupabaseServiceClient();
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `naija-predict-${type}-${dateStr}.csv`;

  try {
    let rows: string[][] = [];

    if (type === "users") {
      const { data: users } = await supabase
        .from("users")
        .select("id, email, display_name, phone, is_admin, created_at")
        .order("created_at", { ascending: false });

      const userIds = (users ?? []).map((u) => u.id);
      let activityByUser: Record<string, { staked: number; won: number; lost: number; pending: number }> = {};
      if (userIds.length > 0) {
        const { data: preds } = await supabase
          .from("predictions")
          .select("user_id, stake_amount, potential_payout, status")
          .in("user_id", userIds);
        for (const p of preds ?? []) {
          const u = p.user_id;
          if (!activityByUser[u]) activityByUser[u] = { staked: 0, won: 0, lost: 0, pending: 0 };
          activityByUser[u].staked += Number(p.stake_amount) || 0;
          if (p.status === "won") activityByUser[u].won += 1;
          else if (p.status === "lost") activityByUser[u].lost += 1;
          else if (p.status === "pending") activityByUser[u].pending += 1;
        }
      }

      rows = [
        ["id", "email", "display_name", "phone", "is_admin", "staked_kobo", "won", "lost", "pending", "created_at"],
        ...(users ?? []).map((u) => {
          const act = activityByUser[u.id] ?? { staked: 0, won: 0, lost: 0, pending: 0 };
          return [
            u.id,
            u.email ?? "",
            u.display_name ?? "",
            u.phone ?? "",
            u.is_admin ? "Yes" : "No",
            String(act.staked),
            String(act.won),
            String(act.lost),
            String(act.pending),
            u.created_at
          ];
        })
      ];
    } else if (type === "activity") {
      const { data: preds } = await supabase
        .from("predictions")
        .select("id, user_id, market_id, market_outcome_id, stake_amount, potential_payout, status, created_at")
        .order("created_at", { ascending: false })
        .limit(10000);

      const userIds = [...new Set((preds ?? []).map((p) => p.user_id))];
      const marketIds = [...new Set((preds ?? []).map((p) => p.market_id))];
      const outcomeIds = [...new Set((preds ?? []).map((p) => p.market_outcome_id))];

      let userMap: Record<string, string> = {};
      let marketMap: Record<string, string> = {};
      let outcomeMap: Record<string, string> = {};

      if (userIds.length > 0) {
        const { data: users } = await supabase
          .from("users")
          .select("id, email, display_name")
          .in("id", userIds);
        for (const u of users ?? []) {
          userMap[u.id] = u.display_name || u.email || u.id.slice(0, 8);
        }
      }
      if (marketIds.length > 0) {
        const { data: markets } = await supabase
          .from("markets")
          .select("id, title")
          .in("id", marketIds);
        for (const m of markets ?? []) {
          marketMap[m.id] = m.title ?? "—";
        }
      }
      if (outcomeIds.length > 0) {
        const { data: outcomes } = await supabase
          .from("market_outcomes")
          .select("id, label")
          .in("id", outcomeIds);
        for (const o of outcomes ?? []) {
          outcomeMap[o.id] = o.label ?? "—";
        }
      }

      rows = [
        ["id", "user_id", "user_label", "market_id", "market_title", "outcome_label", "stake_amount_kobo", "potential_payout_kobo", "status", "created_at"],
        ...(preds ?? []).map((p) => [
          p.id,
          p.user_id,
          userMap[p.user_id] ?? p.user_id.slice(0, 8),
          p.market_id,
          marketMap[p.market_id] ?? "—",
          outcomeMap[p.market_outcome_id] ?? "—",
          String(p.stake_amount),
          String(p.potential_payout),
          p.status,
          p.created_at
        ])
      ];
    } else if (type === "financial") {
      const { data: tx } = await supabase
        .from("transactions")
        .select("id, user_id, type, status, amount, currency, provider, provider_reference, created_at")
        .order("created_at", { ascending: false })
        .limit(10000);

      const { data: ledgerRows } = await supabase
        .from("wallet_ledger")
        .select("id, wallet_id, type, amount, balance_after, reference, created_at")
        .order("created_at", { ascending: false })
        .limit(10000);

      const walletIds = [...new Set((ledgerRows ?? []).map((l) => l.wallet_id))];
      let walletToUser: Record<string, string> = {};
      if (walletIds.length > 0) {
        const { data: wallets } = await supabase
          .from("wallets")
          .select("id, user_id")
          .in("id", walletIds);
        for (const w of wallets ?? []) {
          walletToUser[w.id] = w.user_id;
        }
      }

      const allUserIds = [
        ...new Set([
          ...(tx ?? []).map((t) => t.user_id),
          ...(ledgerRows ?? [])
            .map((l) => walletToUser[l.wallet_id])
            .filter((id): id is string => !!id)
        ])
      ];
      let userMap: Record<string, string> = {};
      if (allUserIds.length > 0) {
        const { data: users } = await supabase
          .from("users")
          .select("id, email, display_name")
          .in("id", allUserIds);
        for (const u of users ?? []) {
          userMap[u.id] = u.display_name || u.email || u.id.slice(0, 8);
        }
      }

      rows = [
        ["source", "id", "user_id", "user_label", "type", "status", "amount_kobo", "balance_after_kobo", "currency", "provider", "reference", "created_at"],
        ...(tx ?? []).map((t) => [
          "transaction",
          t.id,
          t.user_id,
          userMap[t.user_id] ?? t.user_id.slice(0, 8),
          t.type,
          t.status,
          String(t.amount),
          "",
          t.currency ?? "NGN",
          t.provider ?? "",
          t.provider_reference ?? "",
          t.created_at
        ]),
        ...(ledgerRows ?? []).map((l) => [
          "ledger",
          l.id,
          walletToUser[l.wallet_id] ?? "",
          userMap[walletToUser[l.wallet_id]] ?? "",
          l.type,
          "",
          String(l.amount),
          String(l.balance_after),
          "NGN",
          "",
          l.reference ?? "",
          l.created_at
        ])
      ];
    }

    const csvContent = rows.map((row) => row.map(escapeCsvField).join(",")).join("\n");

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`
      }
    });
  } catch (err) {
    console.error("Export error:", err);
    return NextResponse.json(
      { error: "Failed to export data." },
      { status: 500 }
    );
  }
}
