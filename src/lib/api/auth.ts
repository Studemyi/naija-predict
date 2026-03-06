import { NextResponse } from "next/server";
import type { User as AuthUser } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabaseServer";

export type AdminProfile = { id: string; is_admin: boolean };

/**
 * Require an authenticated admin for API routes.
 * Returns either { user, profile, supabase } or a NextResponse (401/403) to return to the client.
 */
export async function requireAdmin(): Promise<
  | { user: AuthUser; profile: AdminProfile; supabase: SupabaseClient }
  | NextResponse
> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("users")
    .select("id, is_admin")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!profile?.is_admin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return { user, profile, supabase };
}
