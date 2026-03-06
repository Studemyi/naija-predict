import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSiteSettings } from "@/lib/siteSettings";
import { Logo } from "@/components/Logo";
import { HeaderSearch } from "@/components/HeaderSearch";
import { UserMenu } from "@/components/UserMenu";
import { HeaderThemeToggle } from "@/components/HeaderThemeToggle";
import { HeaderGetStarted } from "@/components/HeaderGetStarted";

export async function AppHeader() {
  const supabase = await createSupabaseServerClient();
  const [userResult, settings] = await Promise.all([
    supabase.auth.getUser(),
    getSiteSettings()
  ]);
  const {
    data: { user }
  } = userResult;

  let profile: { display_name: string | null; is_admin: boolean; profile_picture_url: string | null } | null = null;
  if (user) {
    const { data } = await supabase
      .from("users")
      .select("display_name, is_admin, profile_picture_url")
      .eq("auth_user_id", user.id)
      .limit(1)
      .maybeSingle();
    profile = data ?? null;
  }

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div className="flex flex-1 items-center gap-2 min-w-0">
          <Logo
            href="/"
            className="shrink-0"
            logoLightUrl={settings.logoLightUrl}
            logoDarkUrl={settings.logoDarkUrl}
          />
          <HeaderSearch />
          <nav className="hidden shrink-0 items-center gap-2 text-sm sm:flex">
            <Link href="/how-it-works" className="header-nav-link flex items-center gap-1.5">
              <svg className="h-4 w-4 shrink-0 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              How it works
            </Link>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            <UserMenu
              displayName={profile?.display_name ?? null}
              isAdmin={profile?.is_admin ?? false}
              profilePictureUrl={profile?.profile_picture_url}
            />
          ) : (
            <>
              <HeaderGetStarted />
              <Link href="/login" className="header-login-link text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline dark:text-blue-400 dark:hover:text-blue-300">
                Log in
              </Link>
              <HeaderThemeToggle />
              <button
                type="button"
                className="dashboard-topbar-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
                aria-label="Menu"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
