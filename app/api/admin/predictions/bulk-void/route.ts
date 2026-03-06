import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";
import { logAdminAction } from "@/lib/adminAuditLog";

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase, profile } = auth;

  const body = (await req.json().catch(() => null)) as { ids?: string[] } | null;
  const ids = Array.isArray(body?.ids) ? body.ids : [];
  if (ids.length === 0) {
    return NextResponse.json(
      { error: "Provide an array of prediction ids." },
      { status: 400 }
    );
  }

  const { data: preds, error: fetchErr } = await supabase
    .from("predictions")
    .select("id, user_id, stake_amount, status")
    .in("id", ids);

  if (fetchErr) {
    return NextResponse.json({ error: fetchErr.message }, { status: 500 });
  }

  const pending = (preds ?? []).filter((p) => p.status === "pending");
  const results: { id: string; ok: boolean; error?: string }[] = [];

  for (const pred of pending) {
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
        results.push({ id: pred.id, ok: false, error: "Wallet not found" });
        continue;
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
      results.push({ id: pred.id, ok: false, error: rpcError.message });
      continue;
    }

    const { error: updateErr } = await supabase
      .from("predictions")
      .update({ status: "voided", updated_at: new Date().toISOString() })
      .eq("id", pred.id);

    if (updateErr) {
      results.push({ id: pred.id, ok: false, error: updateErr.message });
    } else {
      results.push({ id: pred.id, ok: true });
    }
  }

  const voided = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok);

  if (voided > 0) {
    await logAdminAction(supabase, profile.id, "bulk_void_predictions", {
      entityType: "predictions",
      details: { ids, voided, failed: failed.length }
    });
  }
  return NextResponse.json({
    ok: true,
    voided,
    failed: failed.length,
    results: failed.length > 0 ? results : undefined
  });
}
