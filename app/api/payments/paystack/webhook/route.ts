import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabaseService";
import { verifyPaystackSignature } from "@/lib/paystack";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const signature = req.headers.get("x-paystack-signature");
  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (!verifyPaystackSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event: string; data?: { reference?: string; amount?: number } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.event !== "charge.success") {
    return NextResponse.json({ received: true });
  }

  const reference = event.data?.reference;
  const amount = event.data?.amount;
  if (!reference || amount == null) {
    return NextResponse.json({ received: true });
  }

  let supabase;
  try {
    supabase = createSupabaseServiceClient();
  } catch {
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const { data: tx, error: txError } = await supabase
    .from("transactions")
    .select("id, user_id, amount, status")
    .eq("type", "deposit")
    .eq("provider_reference", reference)
    .limit(1)
    .maybeSingle();

  if (txError || !tx) {
    return NextResponse.json({ received: true });
  }

  if (tx.status === "success") {
    return NextResponse.json({ received: true });
  }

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
      return NextResponse.json({ error: "Wallet creation failed" }, { status: 500 });
    }
    walletId = newWallet.id;
  }

  const amountKobo = Number(tx.amount);
  const { error: rpcError } = await supabase.rpc("adjust_wallet_balance", {
    p_wallet_id: walletId,
    p_type: "deposit",
    p_amount: amountKobo,
    p_reference: reference,
    p_metadata: { transaction_id: tx.id }
  });

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message }, { status: 500 });
  }

  await supabase
    .from("transactions")
    .update({ status: "success", updated_at: new Date().toISOString() })
    .eq("id", tx.id);

  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", tx.user_id)
    .eq("type", "deposit")
    .eq("status", "success");
  if (count === 1) {
    await supabase.rpc("add_xp_event_for_user", {
      p_user_id: tx.user_id,
      p_event_type: "first_deposit",
      p_xp_delta: 200,
      p_metadata: { transaction_id: tx.id }
    });
  }

  return NextResponse.json({ received: true });
}
