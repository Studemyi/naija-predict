import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";
import { logAdminAction } from "@/lib/adminAuditLog";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase, profile } = auth;

  const body = (await req.json().catch(() => null)) as
    | {
        status?: string;
      }
    | null;

  if (!body?.status) {
    return NextResponse.json(
      { error: "Status is required." },
      { status: 400 }
    );
  }

  const allowedStatuses = [
    "pending",
    "success",
    "failed",
    "canceled",
    "reversed"
  ];

  if (!allowedStatuses.includes(body.status)) {
    return NextResponse.json(
      { error: "Invalid transaction status." },
      { status: 400 }
    );
  }

  if (body.status === "success") {
    const { data: tx, error: fetchErr } = await supabase
      .from("transactions")
      .select("id, user_id, amount, type, status")
      .eq("id", params.id)
      .single();

    if (fetchErr || !tx) {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }
    if (tx.status !== "pending") {
      return NextResponse.json(
        { error: "Transaction is no longer pending." },
        { status: 400 }
      );
    }
    if (tx.type === "withdrawal") {
      const amountKobo = Number(tx.amount);
      const { data: wallets } = await supabase
        .from("wallets")
        .select("id")
        .eq("user_id", tx.user_id)
        .limit(1);

      let walletId: string;
      if (wallets && wallets.length > 0) {
        walletId = wallets[0].id;
      } else {
        const { data: newWallet, error: insertErr } = await supabase
          .from("wallets")
          .insert({ user_id: tx.user_id })
          .select("id")
          .single();
        if (insertErr || !newWallet) {
          return NextResponse.json({ error: "Wallet not found or could not be created." }, { status: 500 });
        }
        walletId = newWallet.id;
      }

      const { error: rpcError } = await supabase.rpc("adjust_wallet_balance", {
        p_wallet_id: walletId,
        p_type: "withdrawal",
        p_amount: -amountKobo,
        p_reference: tx.id,
        p_metadata: { transaction_id: tx.id }
      });

      if (rpcError) {
        const msg = rpcError.message || "Wallet update failed.";
        if (msg.toLowerCase().includes("insufficient")) {
          return NextResponse.json(
            { error: "User has insufficient balance. Reject the withdrawal instead." },
            { status: 400 }
          );
        }
        return NextResponse.json({ error: msg }, { status: 500 });
      }
    }
  }

  const { error } = await supabase
    .from("transactions")
    .update({ status: body.status, updated_at: new Date().toISOString() })
    .eq("id", params.id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  const { data: tx } = await supabase
    .from("transactions")
    .select("type")
    .eq("id", params.id)
    .single();
  const action = body.status === "success" ? "withdrawal_approve" : "withdrawal_reject";
  if (tx?.type === "withdrawal") {
    await logAdminAction(supabase, profile.id, action, {
      entityType: "transaction",
      entityId: params.id,
      details: { status: body.status }
    });
  }

  return NextResponse.json({ ok: true });
}

