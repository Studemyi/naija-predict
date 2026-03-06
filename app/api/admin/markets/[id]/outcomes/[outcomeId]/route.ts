import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; outcomeId: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const body = (await req.json().catch(() => null)) as
    | { label?: string; odds?: number }
    | null;

  if (!body || (body.label === undefined && body.odds === undefined)) {
    return NextResponse.json(
      { error: "Provide at least one of label or odds." },
      { status: 400 }
    );
  }

  const updates: { label?: string; odds?: number } = {};
  if (body.label !== undefined) {
    const label = typeof body.label === "string" ? body.label.trim() : "";
    if (!label) {
      return NextResponse.json(
        { error: "Label cannot be empty." },
        { status: 400 }
      );
    }
    updates.label = label;
  }
  if (body.odds !== undefined) {
    const odds = Number(body.odds);
    if (Number.isNaN(odds) || odds < 1) {
      return NextResponse.json(
        { error: "Odds must be a number >= 1." },
        { status: 400 }
      );
    }
    updates.odds = odds;
  }

  const { data: outcome } = await supabase
    .from("market_outcomes")
    .select("id, market_id")
    .eq("id", params.outcomeId)
    .eq("market_id", params.id)
    .maybeSingle();

  if (!outcome) {
    return NextResponse.json(
      { error: "Outcome not found or does not belong to this market." },
      { status: 404 }
    );
  }

  const { error } = await supabase
    .from("market_outcomes")
    .update(updates)
    .eq("id", params.outcomeId);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; outcomeId: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const { data: outcome } = await supabase
    .from("market_outcomes")
    .select("id, market_id")
    .eq("id", params.outcomeId)
    .eq("market_id", params.id)
    .maybeSingle();

  if (!outcome) {
    return NextResponse.json(
      { error: "Outcome not found or does not belong to this market." },
      { status: 404 }
    );
  }

  const { count } = await supabase
    .from("predictions")
    .select("id", { count: "exact", head: true })
    .eq("market_outcome_id", params.outcomeId);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        error:
          "Cannot delete outcome: there are predictions referencing it. Void or settle them first."
      },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("market_outcomes")
    .delete()
    .eq("id", params.outcomeId);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
