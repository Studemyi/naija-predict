import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSiteSetting } from "@/lib/siteSettings";

const MIN_AGE_YEARS = 18;

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const marketId = body?.market_id ?? body?.p_market_id;
  const outcomeId = body?.outcome_id ?? body?.p_outcome_id;
  const stakeAmount = body?.stake_amount ?? body?.p_stake_amount;

  if (!marketId || !outcomeId || stakeAmount == null || Number(stakeAmount) <= 0) {
    return NextResponse.json(
      { error: "market_id, outcome_id, and stake_amount are required." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser }
  } = await supabase.auth.getUser();

  if (!authUser) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data: appUser, error: userError } = await supabase
    .from("users")
    .select("id, date_of_birth, terms_accepted_at")
    .eq("auth_user_id", authUser.id)
    .maybeSingle();

  if (userError || !appUser) {
    return NextResponse.json(
      { error: "Unable to resolve user profile." },
      { status: 400 }
    );
  }

  const dob = appUser.date_of_birth ? new Date(appUser.date_of_birth) : null;
  if (!dob || isNaN(dob.getTime())) {
    return NextResponse.json(
      { error: "Date of birth is required. Please complete your profile." },
      { status: 400 }
    );
  }
  const age = (Date.now() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  if (age < MIN_AGE_YEARS) {
    return NextResponse.json(
      { error: "You must be at least 18 years old to place predictions." },
      { status: 400 }
    );
  }

  if (!appUser.terms_accepted_at) {
    return NextResponse.json(
      { error: "You must accept the terms and conditions before placing predictions." },
      { status: 400 }
    );
  }

  const stakeKobo = Number(stakeAmount);
  const [dailyLimitKobo, weeklyLimitKobo] = await Promise.all([
    getSiteSetting<number>("stake_limit_daily_kobo"),
    getSiteSetting<number>("stake_limit_weekly_kobo")
  ]);

  if (dailyLimitKobo != null && dailyLimitKobo > 0) {
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("predictions")
      .select("stake_amount")
      .eq("user_id", appUser.id)
      .gte("created_at", since24h)
      .in("status", ["pending", "won", "lost"]);
    const sum24h = (recent ?? []).reduce((s, p) => s + Number(p.stake_amount), 0);
    if (sum24h + stakeKobo > dailyLimitKobo) {
      return NextResponse.json(
        { error: "Daily staking limit reached. Try again tomorrow." },
        { status: 400 }
      );
    }
  }

  if (weeklyLimitKobo != null && weeklyLimitKobo > 0) {
    const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("predictions")
      .select("stake_amount")
      .eq("user_id", appUser.id)
      .gte("created_at", since7d)
      .in("status", ["pending", "won", "lost"]);
    const sum7d = (recent ?? []).reduce((s, p) => s + Number(p.stake_amount), 0);
    if (sum7d + stakeKobo > weeklyLimitKobo) {
      return NextResponse.json(
        { error: "Weekly staking limit reached. Try again next week." },
        { status: 400 }
      );
    }
  }

  const { data: prediction, error: rpcError } = await supabase.rpc("place_prediction", {
    p_market_id: marketId,
    p_outcome_id: outcomeId,
    p_stake_amount: stakeKobo
  });

  if (rpcError) {
    return NextResponse.json(
      { error: rpcError.message ?? "Failed to place prediction." },
      { status: 400 }
    );
  }

  await supabase.rpc("add_xp_event", {
    p_event_type: "prediction_placed",
    p_xp_delta: 20,
    p_metadata: { market_id: marketId, outcome_id: outcomeId }
  });

  return NextResponse.json({ ok: true, prediction });
}
