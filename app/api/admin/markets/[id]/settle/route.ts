import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";
import { logAdminAction } from "@/lib/adminAuditLog";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase, profile } = auth;

  const body = (await req.json().catch(() => null)) as
    | {
        winningOutcomeId?: string | null;
      }
    | null;

  const winningOutcomeId =
    body && "winningOutcomeId" in body ? body.winningOutcomeId : null;

  const { error } = await supabase.rpc("settle_or_void_market", {
    p_market_id: params.id,
    p_winning_outcome_id: winningOutcomeId
  });

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  const action = winningOutcomeId ? "market_settle" : "market_void";
  await logAdminAction(supabase, profile.id, action, {
    entityType: "market",
    entityId: params.id,
    details: { winning_outcome_id: winningOutcomeId ?? null }
  });

  return NextResponse.json({ ok: true });
}

