import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";
import { logAdminAction } from "@/lib/adminAuditLog";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase, profile } = auth;

  const body = (await req.json().catch(() => null)) as
    | {
        is_admin?: boolean;
        display_name?: string;
        phone?: string;
        suspended?: boolean;
      }
    | null;

  if (!body || Object.keys(body).length === 0) {
    return NextResponse.json(
      { error: "Provide at least one field: is_admin, display_name, phone, or suspended." },
      { status: 400 }
    );
  }

  const updates: {
    is_admin?: boolean;
    display_name?: string | null;
    phone?: string | null;
    suspended_at?: string | null;
  } = {};
  if (typeof body.suspended === "boolean") {
    updates.suspended_at = body.suspended ? new Date().toISOString() : null;
  }
  if (typeof body.is_admin === "boolean") {
    if (body.is_admin === false) {
      const { count } = await supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("is_admin", true);
      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          { error: "Cannot remove admin status from the last admin account." },
          { status: 400 }
        );
      }
    }
    updates.is_admin = body.is_admin;
  }
  if (typeof body.display_name === "string") {
    updates.display_name = body.display_name.trim() || null;
  }
  if (typeof body.phone === "string") {
    updates.phone = body.phone.trim() || null;
  }

  // Prevent suspending the last admin
  if (updates.suspended_at) {
    const { data: target } = await supabase
      .from("users")
      .select("is_admin")
      .eq("id", params.id)
      .single();
    if (target?.is_admin) {
      const { count } = await supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("is_admin", true);
      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          { error: "Cannot suspend the last admin account." },
          { status: 400 }
        );
      }
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabase
    .from("users")
    .update(updates)
    .eq("id", params.id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  await logAdminAction(supabase, profile.id, "user_edit", {
    entityType: "user",
    entityId: params.id,
    details: updates
  });

  return NextResponse.json({ ok: true });
}

