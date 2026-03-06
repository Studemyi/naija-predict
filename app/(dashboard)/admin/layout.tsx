import type { ReactNode } from "react";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { AdminSidebar } from "./AdminSidebar";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  let userDisplayName: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("display_name")
      .eq("auth_user_id", user.id)
      .limit(1)
      .maybeSingle();
    userDisplayName = profile?.display_name ?? user.email ?? null;
  }
  return (
    <div className="flex min-h-0 w-full flex-1 flex-row gap-2 overflow-hidden">
      <AdminSidebar userDisplayName={userDisplayName} />
      <main className="min-w-0 flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
        {children}
      </main>
    </div>
  );
}
