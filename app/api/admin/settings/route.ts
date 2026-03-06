import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

export async function PUT(req: Request) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const body = (await req.json().catch(() => null)) as
    | {
        maintenanceMode?: boolean;
        heroHeadline?: string;
        heroSubheadline?: string;
        siteName?: string;
        footerTagline?: string;
        metaDescription?: string;
        allowSignups?: boolean;
        primaryColor?: string | null;
        trendingMarkets?: {
          enabled?: boolean;
          limit?: number;
          window_hours?: number;
          min_views?: number;
          algorithm?: "views" | "volume" | "views_and_volume";
        };
        newsIntegration?: {
          enabled?: boolean;
          provider?: "third_party_api" | "custom_scraper";
          allowed_domains?: string[];
          max_articles_per_market?: number;
          ttl_minutes?: number;
        };
        secondaryColor?: string | null;
        logoLightUrl?: string | null;
        logoDarkUrl?: string | null;
        faviconUrl?: string | null;
        announcementBanner?: {
          enabled?: boolean;
          text?: string;
          link?: string | null;
        };
        featureTrending?: boolean;
        featureNews?: boolean;
        featureComments?: boolean;
      }
    | null;

  if (!body) {
    return NextResponse.json(
      { error: "Invalid payload." },
      { status: 400 }
    );
  }

  const hexRegex = /^#[0-9A-Fa-f]{6}$/;
  const updates = [
    body.maintenanceMode !== undefined && {
      key: "maintenance_mode",
      value: { value: Boolean(body.maintenanceMode) }
    },
    body.heroHeadline !== undefined && {
      key: "marketing_hero_headline",
      value: { value: body.heroHeadline }
    },
    body.heroSubheadline !== undefined && {
      key: "marketing_hero_subheadline",
      value: { value: body.heroSubheadline }
    },
    body.siteName !== undefined && {
      key: "site_name",
      value: { value: body.siteName }
    },
    body.footerTagline !== undefined && {
      key: "footer_tagline",
      value: { value: body.footerTagline }
    },
    body.metaDescription !== undefined && {
      key: "meta_description",
      value: { value: body.metaDescription }
    },
    body.allowSignups !== undefined && {
      key: "allow_signups",
      value: { value: Boolean(body.allowSignups) }
    },
    body.primaryColor !== undefined && {
      key: "primary_color",
      value: {
        value:
          body.primaryColor === null || body.primaryColor === ""
            ? null
            : hexRegex.test(String(body.primaryColor))
              ? body.primaryColor
              : null
      }
    },
    body.trendingMarkets !== undefined && {
      key: "trending_markets",
      value: body.trendingMarkets
    },
    body.newsIntegration !== undefined && {
      key: "news_integration",
      value: body.newsIntegration
    },
    body.secondaryColor !== undefined && {
      key: "secondary_color",
      value: {
        value:
          body.secondaryColor === null || body.secondaryColor === ""
            ? null
            : hexRegex.test(String(body.secondaryColor))
              ? body.secondaryColor
              : null
      }
    },
    body.logoLightUrl !== undefined && {
      key: "logo_light_url",
      value: { value: body.logoLightUrl === null || body.logoLightUrl === "" ? null : String(body.logoLightUrl).trim() }
    },
    body.logoDarkUrl !== undefined && {
      key: "logo_dark_url",
      value: { value: body.logoDarkUrl === null || body.logoDarkUrl === "" ? null : String(body.logoDarkUrl).trim() }
    },
    body.faviconUrl !== undefined && {
      key: "favicon_url",
      value: { value: body.faviconUrl === null || body.faviconUrl === "" ? null : String(body.faviconUrl).trim() }
    },
    body.announcementBanner !== undefined && {
      key: "announcement_banner",
      value: body.announcementBanner
    },
    body.featureTrending !== undefined && {
      key: "feature_trending",
      value: { value: Boolean(body.featureTrending) }
    },
    body.featureNews !== undefined && {
      key: "feature_news",
      value: { value: Boolean(body.featureNews) }
    },
    body.featureComments !== undefined && {
      key: "feature_comments",
      value: { value: Boolean(body.featureComments) }
    }
  ].filter(Boolean) as { key: string; value: unknown }[];

  if (updates.length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabase.from("site_settings").upsert(
    updates.map((u) => ({
      key: u.key,
      value: u.value
    })),
    { onConflict: "key" }
  );

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}

