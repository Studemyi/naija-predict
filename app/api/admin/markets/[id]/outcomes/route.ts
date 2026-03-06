import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const body = (await req.json().catch(() => null)) as
    | { label?: string; odds?: number }
    | null;

  if (!body || typeof body.label !== "string" || body.label.trim() === "") {
    return NextResponse.json(
      { error: "label is required and must be non-empty." },
      { status: 400 }
    );
  }

  const odds = Number(body.odds);
  if (Number.isNaN(odds) || odds < 1) {
    return NextResponse.json(
      { error: "odds must be a number >= 1." },
      { status: 400 }
    );
  }

  const { data: market } = await supabase
    .from("markets")
    .select("id")
    .eq("id", params.id)
    .maybeSingle();

  if (!market) {
    return NextResponse.json(
      { error: "Market not found." },
      { status: 404 }
    );
  }

  const { data: outcome, error } = await supabase
    .from("market_outcomes")
    .insert({
      market_id: params.id,
      label: body.label.trim(),
      odds
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json(outcome, { status: 201 });
}
