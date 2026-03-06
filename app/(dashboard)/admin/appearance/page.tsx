import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getAppearanceSettings } from "@/lib/siteSettings";
import { AdminPageHeader } from "../AdminPageHeader";
import { AppearanceForm } from "./AppearanceForm";

export default async function AdminAppearancePage() {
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

  const settings = await getAppearanceSettings();

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Appearance"
        caption="Primary and secondary colors, logo, and favicon. Leave URLs empty to use the default assets."
      />
      <div className="card p-6">
        <AppearanceForm
          initialPrimaryColor={settings.primaryColor}
          initialSecondaryColor={settings.secondaryColor}
          initialLogoLightUrl={settings.logoLightUrl}
          initialLogoDarkUrl={settings.logoDarkUrl}
          initialFaviconUrl={settings.faviconUrl}
        />
      </div>
    </div>
  );
}
