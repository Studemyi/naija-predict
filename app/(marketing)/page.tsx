import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSiteSettings } from "@/lib/siteSettings";
import { getHomeStats } from "@/lib/homeStats";
import { getTopPerformingMarkets } from "@/lib/topPerformingMarkets";
import { InlineLoginCard } from "./InlineLoginCard";
import { HeroCtaBar } from "./HeroCtaBar";
import { HotMarketsTicker } from "./HotMarketsTicker";

export default async function MarketingHomePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/markets");
  }

  const [siteSettings, homeStats, initialMarkets] = await Promise.all([
    getSiteSettings(),
    getHomeStats(),
    getTopPerformingMarkets(5)
  ]);

  const heroHeadline =
    siteSettings.marketingHeroHeadline ??
    "Nigeria’s truth economy\nstarts here.";
  const heroSubheadline =
    siteSettings.marketingHeroSubheadline ??
    "Trade real-time predictions on Nigeria’s most decisive moments — politics, economy, crypto, and culture.";
  const maintenanceMode = siteSettings.maintenanceMode ?? false;

  const allowSignups = siteSettings.allowSignups;

  const predCount = homeStats.predCount;
  const amountTraded = homeStats.amountTradedKobo;
  const categoriesLabel =
    homeStats.categories.length > 0
      ? homeStats.categories.join(", ")
      : "policy, FX, sports";

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      {/* Soft background accents: light mode only; dark mode uses solid bg */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 top-10 h-64 w-64 rounded-full bg-emerald-100 blur-3xl dark:opacity-0" />
        <div className="absolute right-0 top-40 h-72 w-72 rounded-full bg-lime-100 blur-3xl dark:opacity-0" />
        <div className="absolute bottom-0 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-amber-50 blur-3xl dark:opacity-0" />
      </div>

      <div className="relative mx-auto flex min-h-screen min-w-0 max-w-6xl flex-col px-4 pb-16 pt-6 md:px-8">
        {/* Hero */}
        <section
          id="hero-form"
          className="mb-14 grid min-w-0 flex-1 items-center gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] md:gap-10"
        >
          {/* Left: headline, strip, stats, then CTA */}
          <div className="min-w-0">
            <h1 className="whitespace-pre-line text-4xl font-black leading-tight tracking-tight text-gray-900 dark:text-gray-100 sm:text-5xl md:text-6xl">
              {heroHeadline}
            </h1>
            <p className="lead mt-5 max-w-xl">
              {heroSubheadline}
            </p>

            {/* Social proof & quick stats – above signup line */}
            <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
              <div className="flex flex-wrap gap-3">
                <span className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600 dark:text-gray-300">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {predCount > 0 ? predCount.toLocaleString("en-NG") : "90+"}
                  </span>{" "}
                  predictions placed
                </span>
                <span className="rounded-full bg-white px-3 py-1 text-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600 dark:text-gray-300">
                  Live markets in{" "}
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {categoriesLabel}
                  </span>
                </span>
              </div>
            </div>

            {/* Search + primary CTA: real search to /markets?q= */}
            <HeroCtaBar allowSignups={allowSignups} maintenanceMode={maintenanceMode} />
          </div>

          {/* Right: Visual mashup – YouTube grid + Sportybet odds */}
          <div className="relative min-w-0">
            <div className="absolute -right-6 -top-10 hidden h-24 w-24 rounded-full bg-gradient-to-br from-emerald-200 to-lime-200 blur-2xl dark:opacity-30 md:block" />
            <div className="relative w-full min-w-0 overflow-hidden rounded-3xl border border-gray-200 bg-white p-4 shadow-card backdrop-blur dark:border-gray-700 dark:bg-gray-900 dark:shadow-none md:p-5">
              {/* Top bar */}
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
                  <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse-live" aria-hidden />
                  <span className="h-2 w-2 rounded-full bg-amber-300 dark:bg-amber-500" />
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                    Today&apos;s hot markets
                  </span>
                </div>
                <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-sm font-semibold uppercase tracking-widest text-red-600 dark:text-red-400 animate-pulse-live">
                  Live
                </span>
              </div>

              {/* Hot markets: SSR initial data, client refetch on interval */}
              <HotMarketsTicker initialMarkets={initialMarkets} />

              {/* Featured market strip */}
              <div className="mt-3 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-lime-400 p-[1px] dark:from-emerald-700 dark:via-emerald-600 dark:to-lime-500">
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-white px-4 py-4 dark:bg-gray-900 sm:flex-row sm:items-center sm:gap-6">
                  <div className="space-y-1">
                    <h3 className="eyebrow block mt-0">
                      Featured market
                    </h3>
                    <p className="text-sm text-gray-600 max-w-sm dark:text-gray-400">
                      Take a high-conviction position today and track how
                      Nigeria&apos;s belief shifts.
                    </p>
                  </div>
                  <Link
                    href="/markets"
                    className="btn-cta-primary shrink-0 min-w-[140px] text-center"
                  >
                    View markets →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* For smart Nigerian forecasters – standalone section */}
        <section className="mb-14 min-w-0">
          <div className="min-w-0 overflow-hidden rounded-2xl bg-gradient-to-r from-primary/90 via-emerald-500 to-lime-400 p-[1px] shadow-lg shadow-primary/30 dark:from-primary/80 dark:via-emerald-600 dark:to-lime-500">
            <div className="flex min-w-0 flex-col items-start justify-between gap-4 rounded-2xl bg-white px-4 py-4 shadow-inner dark:bg-gray-900 md:flex-row md:items-center md:gap-6 md:px-6 md:py-5">
              <div className="min-w-0 flex-1">
                <h2 className="heading-section">
                  For smart Nigerian forecasters
                </h2>
                <p className="lead max-w-xl">
                  See what Nigerians believe will happen next in politics,
                  money, crypto, and culture.
                </p>
              </div>
              <Link
                href="#hero-form"
                className="btn-cta-primary shrink-0"
              >
                Explore markets
              </Link>
            </div>
          </div>
        </section>

        {/* Rewards / deeper CTA */}
        <section
          id="rewards"
          className="mb-14 min-w-0 overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-r from-white via-emerald-50 to-lime-50 px-4 py-5 text-gray-800 shadow-cta dark:border-emerald-600/40 dark:from-gray-900 dark:via-emerald-950/50 dark:to-gray-900 dark:text-gray-200 md:px-7 md:py-6"
        >
          <div className="grid min-w-0 grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,400px)] md:gap-8">
            {/* Left: copy */}
            <div className="flex min-w-0 max-w-xl flex-col space-y-4 text-left">
              <h2 className="eyebrow mt-0">
                Where Nigeria thinks out loud
              </h2>
              <h3 className="heading-subsection mt-0">
                XP, streaks, and weekly leaderboards for accurate forecasters.
              </h3>
              <p className="body mt-0 max-w-xl">
                Build a public track record of being right, climb Nigerian
                leaderboards, and see which voices consistently spot the signal
                before the crowd.
              </p>
            </div>
            {/* Right: login card + new user CTA */}
            <div id="login" className="flex min-w-0 w-full flex-col gap-4 md:mt-0">
              <InlineLoginCard />
              <p className="body text-center">
                New here?{" "}
                {allowSignups ? (
                  <Link href="/signup" className="font-semibold text-primary no-underline hover:underline dark:text-green-400">
                    Get started free
                  </Link>
                ) : (
                  <span className="text-gray-500 dark:text-gray-400">Signups temporarily closed</span>
                )}
              </p>
            </div>
          </div>
        </section>

        {/* How it works – below Where Nigeria thinks out loud */}
        <section
          id="how-it-works"
          className="mb-14 grid min-w-0 gap-6 border-t border-gray-200 pt-14 dark:border-gray-700 md:gap-8 lg:grid-cols-3"
        >
          <div className="min-w-0 space-y-2">
            <p className="eyebrow">
              How it works
            </p>
            <h2 className="heading-section">
              Turn insight into income, simply.
            </h2>
            <p className="body">
              From your first prediction to settlement, everything uses familiar
              Nigerian UX patterns and clear rules.
            </p>
          </div>
          <div className="min-w-0 space-y-3 text-base text-gray-700 dark:text-gray-300">
            <div className="rounded-2xl bg-white p-3 ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600">
              <h3 className="heading-subsection text-base font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                1. Explore
              </h3>
              <p className="m-0">
                a Google-like board of live questions on politics, FX, sports, and
                culture that Nigerians are actually talking about.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-3 ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600">
              <h3 className="heading-subsection text-base font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                2. Watch
              </h3>
              <p className="m-0">
                YouTube-style market tiles with live sentiment, views, and closing
                timers.
              </p>
            </div>
          </div>
          <div className="min-w-0 space-y-3 text-base text-gray-700 dark:text-gray-300">
            <div className="rounded-2xl bg-white p-3 ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600">
              <h3 className="heading-subsection text-base font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                3. Take a position
              </h3>
              <p className="m-0">
                Buy YES or NO based on where you believe the outcome will land.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-3 ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600">
              <h3 className="heading-subsection text-base font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                4. Earn when you’re right
              </h3>
              <p className="m-0">
                When events resolve from official sources, winning positions are
                settled automatically.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

