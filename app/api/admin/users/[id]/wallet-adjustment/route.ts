import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const body = (await req.json().catch(() => null)) as
    | { amount_kobo?: number; reason?: string }
    | null;
  const amountKobo = typeof body?.amount_kobo === "number" ? Math.round(body.amount_kobo) : null;
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";

  if (amountKobo === null || amountKobo === 0) {
    return NextResponse.json(
      { error: "Provide amount_kobo (non-zero integer, positive for credit, negative for debit)." },
      { status: 400 }
    );
  }

  const serviceClient = getSupabaseServiceClientIfAvailable();
  const client = serviceClient ?? supabase;

  const { data: wallet, error: walletErr } = await client
    .from("wallets")
    .select("id, balance")
    .eq("user_id", params.id)
    .limit(1)
    .maybeSingle();

  if (walletErr || !wallet) {
    return NextResponse.json(
      { error: "Wallet not found for this user." },
      { status: 404 }
    );
  }

  if (amountKobo < 0 && Number(wallet.balance) + amountKobo < 0) {
    return NextResponse.json(
      { error: "Insufficient balance for this debit." },
      { status: 400 }
    );
  }

  const { error: rpcError } = await client.rpc("adjust_wallet_balance", {
    p_wallet_id: wallet.id,
    p_type: "adjustment",
    p_amount: amountKobo,
    p_reference: null,
    p_metadata: {
      reason: reason || "Admin adjustment",
      admin_id: auth.profile.id
    }
  });

  if (rpcError) {
    return NextResponse.json(
      { error: rpcError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
