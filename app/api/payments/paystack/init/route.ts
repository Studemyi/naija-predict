import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getPaystackSecretKey } from "@/lib/env";
import { PAYSTACK_API_BASE_URL } from "@/lib/paystack";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const formData = await req.formData();
  const amount = Number(formData.get("amount") ?? 0);

  if (!amount || amount < 500) {
    return NextResponse.json(
      { error: "Minimum deposit is ₦500." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Resolve app user (public.users.id) from auth user
  const { data: appUser, error: appUserError } = await supabase
    .from("users")
    .select("id")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (appUserError || !appUser) {
    return NextResponse.json(
      { error: "Unable to resolve user profile for deposit." },
      { status: 400 }
    );
  }

  const kobo = amount * 100;

  const txRef = `NGP-${Date.now()}`;

  await supabase.from("transactions").insert({
    user_id: appUser.id,
    type: "deposit",
    status: "pending",
    amount: kobo,
    currency: "NGN",
    provider: "paystack",
    provider_reference: txRef
  });

  // Omit "channels" so Paystack shows all methods enabled in Dashboard (card, bank, USSD, Apple Pay, etc.).
  const paystackKey = getPaystackSecretKey();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const res = await fetch(
    `${PAYSTACK_API_BASE_URL}/transaction/initialize`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: kobo,
        email: user.email,
        reference: txRef,
        callback_url: siteUrl ? `${siteUrl}/wallet?reference=${encodeURIComponent(txRef)}` : undefined
      })
    }
  );

  const json = await res.json();
  if (!json.status) {
    return NextResponse.json(
      { error: json.message ?? "Unable to init Paystack transaction" },
      { status: 400 }
    );
  }

  return NextResponse.redirect(json.data.authorization_url);
}

