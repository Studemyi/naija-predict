import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import {
  NIGERIAN_BANK_CODES,
  getBankNameByCode
} from "@/lib/nigerian-banks";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const formData = await req.formData();
  const amount = Number(formData.get("amount") ?? 0);
  const bankCode = String(formData.get("bank_code") ?? "").trim();
  const accountNumber = String(formData.get("account_number") ?? "").trim();
  const accountName = String(formData.get("account_name") ?? "").trim();

  const redirectToWallet = (errorCode: string) =>
    NextResponse.redirect(new URL(`/wallet?error=${errorCode}`, req.url));

  if (!amount || amount < 1000) {
    return redirectToWallet("min_withdrawal");
  }

  if (!bankCode || !NIGERIAN_BANK_CODES.has(bankCode)) {
    return redirectToWallet("invalid_bank");
  }

  if (!/^[0-9]{10}$/.test(accountNumber)) {
    return redirectToWallet("invalid_account");
  }

  if (!accountName) {
    return redirectToWallet("invalid_account_name");
  }

  const bankName = getBankNameByCode(bankCode) ?? bankCode;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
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
    return redirectToWallet("profile_error");
  }

  const amountKobo = amount * 100;
  const { data: wallet } = await supabase
    .from("wallets")
    .select("id, balance")
    .eq("user_id", appUser.id)
    .limit(1)
    .maybeSingle();

  const balance = wallet?.balance ?? 0;
  if (balance < amountKobo) {
    return redirectToWallet("insufficient_balance");
  }

  await supabase.from("transactions").insert({
    user_id: appUser.id,
    type: "withdrawal",
    status: "pending",
    amount: amountKobo,
    currency: "NGN",
    provider: "manual",
    metadata: {
      bank_code: bankCode,
      bank_name: bankName,
      account_number: accountNumber,
      account_name: accountName
    }
  });

  return NextResponse.redirect(new URL("/wallet", req.url));
}

