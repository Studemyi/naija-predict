import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const body = (await req.json().catch(() => null)) as
    | { status?: string; notes?: string }
    | null;

  const status = body?.status;
  if (status !== "verified" && status !== "rejected" && status !== "pending") {
    return NextResponse.json(
      { error: "Provide status: verified, rejected, or pending." },
      { status: 400 }
    );
  }

  const notes = typeof body?.notes === "string" ? body.notes.trim() : null;

  const { data: existing } = await supabase
    .from("user_kyc")
    .select("user_id")
    .eq("user_id", params.id)
    .maybeSingle();

  const row = {
    user_id: params.id,
    status,
    ...(notes !== null && { notes }),
    updated_at: new Date().toISOString()
  };

  if (existing) {
    const { error } = await supabase
      .from("user_kyc")
      .update(row)
      .eq("user_id", params.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await supabase.from("user_kyc").insert({
      user_id: params.id,
      status,
      notes: notes ?? null
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true });
}
