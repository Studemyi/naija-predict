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

  const body = (await req.json().catch(() => null)) as { action?: string } | null;
  if (body?.action !== "void") {
    return NextResponse.json(
      { error: "Action must be 'void'." },
      { status: 400 }
    );
  }

  const { data: pred, error: fetchErr } = await supabase
    .from("predictions")
    .select("id, user_id, stake_amount, status")
    .eq("id", params.id)
    .single();

  if (fetchErr || !pred) {
    return NextResponse.json({ error: "Prediction not found." }, { status: 404 });
  }
  if (pred.status !== "pending") {
    return NextResponse.json(
      { error: "Only pending predictions can be voided." },
      { status: 400 }
    );
  }

  const { data: wallets } = await supabase
    .from("wallets")
    .select("id")
    .eq("user_id", pred.user_id)
    .limit(1);

  let walletId: string;
  if (wallets && wallets.length > 0) {
    walletId = wallets[0].id;
  } else {
    const { data: newWallet, error: insertErr } = await supabase
      .from("wallets")
      .insert({ user_id: pred.user_id })
      .select("id")
      .single();
    if (insertErr || !newWallet) {
      return NextResponse.json({ error: "Wallet not found or could not be created." }, { status: 500 });
    }
    walletId = newWallet.id;
  }

  const stakeAmount = Number(pred.stake_amount);
  const { error: rpcError } = await supabase.rpc("adjust_wallet_balance", {
    p_wallet_id: walletId,
    p_type: "prediction_refund",
    p_amount: stakeAmount,
    p_reference: pred.id,
    p_metadata: { prediction_id: pred.id, admin_void: true }
  });

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message }, { status: 500 });
  }

  const { error: updateErr } = await supabase
    .from("predictions")
    .update({ status: "voided", updated_at: new Date().toISOString() })
    .eq("id", params.id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  await logAdminAction(supabase, profile.id, "void_prediction", {
    entityType: "prediction",
    entityId: params.id,
    details: { user_id: pred.user_id, stake_amount: pred.stake_amount }
  });

  return NextResponse.json({ ok: true });
}
