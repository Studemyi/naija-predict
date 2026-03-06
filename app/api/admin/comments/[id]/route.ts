import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase, profile } = auth;

  const body = (await req.json().catch(() => null)) as
    | { action?: string; reason?: string; body?: string }
    | null;

  if (!body?.action || !["hide", "delete", "edit"].includes(body.action)) {
    return NextResponse.json(
      { error: "Action must be one of 'hide', 'delete', or 'edit'." },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchErr } = await supabase
    .from("comments")
    .select("id, status, body")
    .eq("id", params.id)
    .single();

  if (fetchErr || !existing) {
    return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  }

  const moderationReason = body.reason && body.reason.trim().length > 0
    ? body.reason.trim()
    : null;

  const updates: Record<string, unknown> = {
    moderated_by: profile.id,
    moderated_at: new Date().toISOString(),
    moderation_reason: moderationReason
  };

  if (body.action === "hide") {
    updates.status = "hidden";
  } else if (body.action === "delete") {
    updates.status = "deleted";
    updates.body = "";
  } else if (body.action === "edit") {
    const newBody = body.body?.trim();
    if (!newBody) {
      return NextResponse.json(
        { error: "Edited body must not be empty." },
        { status: 400 }
      );
    }
    updates.body = newBody;
    updates.edited_at = new Date().toISOString();
    // Keep status visible so users still see the comment, but mark as moderated
    if (existing.status === "visible") {
      updates.status = "visible";
    }
  }

  const { error: updateErr } = await supabase
    .from("comments")
    .update(updates)
    .eq("id", params.id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

