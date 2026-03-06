import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { AppHeader } from "@/components/AppHeader";
import { Footer } from "@/components/Footer";
import { DashboardLayoutWrapper } from "@/components/dashboard/DashboardLayoutWrapper";
import { UserDashboardLayout } from "@/components/dashboard/UserDashboardLayout";
import { getSiteSettings } from "@/lib/siteSettings";

export default async function DashboardLayout({
  children
}: {
  children: ReactNode;
}) {
  const supabase = await createSupabaseServerClient();

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Ensure a profile row exists (required for wallet FK)
  const { error: upsertError } = await supabase.from("users").upsert(
    {
      auth_user_id: user.id,
      email: user.email ?? "",
      display_name: user.email?.split("@")[0] ?? "Vantage forecaster"
    },
    { onConflict: "auth_user_id" }
  );

  if (upsertError) {
    console.error("Layout: users upsert failed", upsertError);
  }

  // Ensure wallet exists, load settings and profile in parallel
  const [, settings, profileRow] = await Promise.all([
    supabase.rpc("get_or_create_wallet"),
    getSiteSettings(),
    supabase
      .from("users")
      .select("display_name, is_admin, profile_picture_url")
      .eq("auth_user_id", user.id)
      .limit(1)
      .maybeSingle()
  ]);

  const profile = profileRow.data;
  const siteName = settings.siteName?.trim() || "Naija Predict";

  return (
    <DashboardLayoutWrapper
      sidebarProps={{
        siteName,
        displayName: profile?.display_name ?? null,
        email: user.email ?? null,
        isAdmin: profile?.is_admin ?? false,
        profilePictureUrl: profile?.profile_picture_url ?? null,
        logoLightUrl: settings.logoLightUrl,
        logoDarkUrl: settings.logoDarkUrl
      }}
      footer={
        <Footer
          siteName={settings.siteName}
          footerTagline={settings.footerTagline}
        />
      }
    >
      {/* DashboardLayoutWrapper handles admin routes (provides container) */}
      {/* UserDashboardLayout handles user routes (receives header/footer as props from server) */}
      <UserDashboardLayout
        header={<AppHeader />}
        footer={<Footer siteName={settings.siteName} footerTagline={settings.footerTagline} />}
      >
        {children}
      </UserDashboardLayout>
    </DashboardLayoutWrapper>
  );
}

