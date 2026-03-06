import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";
import { createSupabaseServiceClient } from "@/lib/supabaseService";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const body = (await req.json().catch(() => null)) as { password?: string } | null;

  if (!body || typeof body.password !== "string") {
    return NextResponse.json(
      { error: "Provide a password." },
      { status: 400 }
    );
  }

  const password = body.password.trim();
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Password must be at least 6 characters." },
      { status: 400 }
    );
  }

  let adminClient;
  try {
    adminClient = createSupabaseServiceClient();
  } catch {
    return NextResponse.json(
      { error: "Server configuration error." },
      { status: 500 }
    );
  }

  const { data: userRow, error: lookupError } = await adminClient
    .from("users")
    .select("auth_user_id")
    .eq("id", params.id)
    .limit(1)
    .maybeSingle();

  if (lookupError || !userRow?.auth_user_id) {
    return NextResponse.json(
      { error: "User not found." },
      { status: 404 }
    );
  }

  const { error: updateError } = await adminClient.auth.admin.updateUserById(
    userRow.auth_user_id,
    { password }
  );

  if (updateError) {
    return NextResponse.json(
      { error: updateError.message },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
