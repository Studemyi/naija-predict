import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getAdminSiteSettings } from "@/lib/siteSettings";
import { AdminPageHeader } from "../AdminPageHeader";
import { SettingsTabs } from "./SettingsTabs";

export default async function AdminSettingsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("is_admin")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!profile?.is_admin) {
    redirect("/markets");
  }

  const settings = await getAdminSiteSettings();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Site settings"
        caption="Configure identity, marketing copy, access, trending, and news. Each section saves independently."
      />
      <div className="card p-6">
        <SettingsTabs settings={settings} />
      </div>
    </div>
  );
}
