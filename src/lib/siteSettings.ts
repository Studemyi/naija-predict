import { cache } from "react";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";

export type SiteSettings = {
  siteName: string;
  metaDescription: string;
  footerTagline: string;
  allowSignups: boolean;
  primaryColor: string | null;
  /** Marketing page only */
  marketingHeroHeadline?: string;
  marketingHeroSubheadline?: string;
  maintenanceMode?: boolean;
  /** Branding */
  logoLightUrl?: string | null;
  logoDarkUrl?: string | null;
  faviconUrl?: string | null;
};

const defaults: SiteSettings = {
  siteName: "Vantage NG",
  metaDescription: "Nigeria's prediction market for politics, economy, crypto, and culture.",
  footerTagline: "Nigeria's prediction market for politics, economy, crypto, and culture.",
  allowSignups: true,
  primaryColor: null
};

function getVal<T>(value: unknown): T | undefined {
  if (value != null && typeof value === "object" && "value" in value) {
    return (value as { value: T }).value;
  }
  return undefined;
}

async function getSiteSettingsUncached(): Promise<SiteSettings> {
  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) return defaults;

  const { data: rows } = await supabase.from("site_settings").select("key, value");
  if (!rows || rows.length === 0) return defaults;

  const map = new Map(rows.map((r) => [r.key, r.value]));
  return {
    siteName: (getVal<string>(map.get("site_name")) ?? defaults.siteName).trim() || defaults.siteName,
    metaDescription: (getVal<string>(map.get("meta_description")) ?? defaults.metaDescription).trim() || defaults.metaDescription,
    footerTagline: (getVal<string>(map.get("footer_tagline")) ?? defaults.footerTagline).trim() || defaults.footerTagline,
    allowSignups: getVal<boolean>(map.get("allow_signups")) ?? defaults.allowSignups,
    primaryColor: getVal<string | null>(map.get("primary_color")) ?? defaults.primaryColor,
    marketingHeroHeadline: getVal<string>(map.get("marketing_hero_headline"))?.trim(),
    marketingHeroSubheadline: getVal<string>(map.get("marketing_hero_subheadline"))?.trim(),
    maintenanceMode: getVal<boolean>(map.get("maintenance_mode")),
    logoLightUrl: getVal<string | null>(map.get("logo_light_url")) ?? null,
    logoDarkUrl: getVal<string | null>(map.get("logo_dark_url")) ?? null,
    faviconUrl: getVal<string | null>(map.get("favicon_url")) ?? null
  };
}

/** Cached per-request so root layout and dashboard layout share one DB read. */
export const getSiteSettings = cache(getSiteSettingsUncached);

/**
 * Get a single site setting by key. Returns the raw value from the database.
 * Use this for settings that aren't part of the main SiteSettings type.
 */
export async function getSiteSetting<T = unknown>(key: string): Promise<T | null> {
  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) return null;

  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();

  if (!data?.value) return null;
  
  // Handle the { value: T } wrapper format
  if (typeof data.value === "object" && data.value !== null && "value" in data.value) {
    return (data.value as { value: T }).value;
  }
  
  return data.value as T;
}

/** Appearance/branding settings for admin Appearance page and app (logo, colors). */
export type AppearanceSettings = {
  primaryColor: string | null;
  secondaryColor: string | null;
  logoLightUrl: string | null;
  logoDarkUrl: string | null;
  faviconUrl: string | null;
};

export async function getAppearanceSettings(): Promise<AppearanceSettings> {
  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) {
    return {
      primaryColor: null,
      secondaryColor: null,
      logoLightUrl: null,
      logoDarkUrl: null,
      faviconUrl: null
    };
  }
  const { data: rows } = await supabase.from("site_settings").select("key, value");
  if (!rows || rows.length === 0) {
    return {
      primaryColor: null,
      secondaryColor: null,
      logoLightUrl: null,
      logoDarkUrl: null,
      faviconUrl: null
    };
  }
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const get = (key: string): unknown => map.get(key);
  const getVal = <T>(key: string): T | null => {
    const v = get(key);
    if (v != null && typeof v === "object" && "value" in v) return (v as { value: T }).value as T;
    return (v as T) ?? null;
  };
  return {
    primaryColor: getVal<string | null>("primary_color") ?? null,
    secondaryColor: getVal<string | null>("secondary_color") ?? null,
    logoLightUrl: getVal<string | null>("logo_light_url") ?? null,
    logoDarkUrl: getVal<string | null>("logo_dark_url") ?? null,
    faviconUrl: getVal<string | null>("favicon_url") ?? null
  };
}

/** Behaviour settings for admin Behaviour page. */
export type BehaviourSettings = {
  maintenanceMode: boolean;
  allowSignups: boolean;
  announcementBanner: {
    enabled: boolean;
    text: string;
    link: string | null;
  };
  featureTrending: boolean;
  featureNews: boolean;
  featureComments: boolean;
};

export async function getBehaviourSettings(): Promise<BehaviourSettings> {
  const supabase = getSupabaseServiceClientIfAvailable();
  const defaults: BehaviourSettings = {
    maintenanceMode: false,
    allowSignups: true,
    announcementBanner: { enabled: false, text: "", link: null },
    featureTrending: true,
    featureNews: true,
    featureComments: true
  };
  if (!supabase) return defaults;
  const { data: rows } = await supabase.from("site_settings").select("key, value");
  if (!rows || rows.length === 0) return defaults;
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const getVal = <T>(key: string): T | undefined => {
    const v = map.get(key);
    if (v != null && typeof v === "object" && "value" in v) return (v as { value: T }).value;
    return v as T;
  };
  const rawBanner = map.get("announcement_banner") as { enabled?: boolean; text?: string; link?: string | null } | undefined;
  return {
    maintenanceMode: getVal<boolean>("maintenance_mode") ?? defaults.maintenanceMode,
    allowSignups: getVal<boolean>("allow_signups") ?? defaults.allowSignups,
    announcementBanner: {
      enabled: rawBanner?.enabled ?? defaults.announcementBanner.enabled,
      text: rawBanner?.text ?? defaults.announcementBanner.text,
      link: rawBanner?.link ?? defaults.announcementBanner.link
    },
    featureTrending: getVal<boolean>("feature_trending") ?? defaults.featureTrending,
    featureNews: getVal<boolean>("feature_news") ?? defaults.featureNews,
    featureComments: getVal<boolean>("feature_comments") ?? defaults.featureComments
  };
}

/** All settings needed for admin settings forms (site identity, marketing, access, trending, news). */
export type AdminSiteSettingsForm = {
  siteName: string;
  footerTagline: string;
  metaDescription: string;
  heroHeadline: string;
  heroSubheadline: string;
  allowSignups: boolean;
  maintenanceMode: boolean;
  trendingMarkets: {
    enabled: boolean;
    limit: number;
    window_hours: number;
    min_views: number;
    algorithm: "views" | "volume" | "views_and_volume";
  };
  newsIntegration: {
    enabled: boolean;
    provider: "third_party_api" | "custom_scraper";
    max_articles_per_market: number;
    ttl_minutes: number;
    allowed_domains: string[];
  };
};

const adminDefaults: AdminSiteSettingsForm = {
  siteName: "Naija Predict",
  footerTagline: "",
  metaDescription: "",
  heroHeadline: "Turn Naija news into winning predictions.",
  heroSubheadline:
    "Just like searching Google, start by typing what you're curious about. We surface real Nigerian markets, live odds, and community sentiment so you can act before everybody else.",
  allowSignups: true,
  maintenanceMode: false,
  trendingMarkets: {
    enabled: true,
    limit: 4,
    window_hours: 24,
    min_views: 3,
    algorithm: "views"
  },
  newsIntegration: {
    enabled: true,
    provider: "third_party_api",
    max_articles_per_market: 5,
    ttl_minutes: 15,
    allowed_domains: []
  }
};

export async function getAdminSiteSettings(): Promise<AdminSiteSettingsForm> {
  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) return adminDefaults;

  const { data: rows } = await supabase.from("site_settings").select("key, value");
  if (!rows || rows.length === 0) return adminDefaults;

  const map = new Map(rows.map((r) => [r.key, r.value]));
  const rawTrending = map.get("trending_markets") as AdminSiteSettingsForm["trendingMarkets"] | undefined;
  const rawNews = map.get("news_integration") as AdminSiteSettingsForm["newsIntegration"] | undefined;
  return {
    siteName: (getVal<string>(map.get("site_name")) ?? adminDefaults.siteName).trim() || adminDefaults.siteName,
    footerTagline: (getVal<string>(map.get("footer_tagline")) ?? adminDefaults.footerTagline).trim(),
    metaDescription: (getVal<string>(map.get("meta_description")) ?? adminDefaults.metaDescription).trim(),
    heroHeadline:
      (getVal<string>(map.get("marketing_hero_headline")) ?? adminDefaults.heroHeadline).trim() ||
      adminDefaults.heroHeadline,
    heroSubheadline:
      (getVal<string>(map.get("marketing_hero_subheadline")) ?? adminDefaults.heroSubheadline).trim() ||
      adminDefaults.heroSubheadline,
    allowSignups: getVal<boolean>(map.get("allow_signups")) ?? adminDefaults.allowSignups,
    maintenanceMode: getVal<boolean>(map.get("maintenance_mode")) ?? adminDefaults.maintenanceMode,
    trendingMarkets: {
      enabled: rawTrending?.enabled ?? adminDefaults.trendingMarkets.enabled,
      limit: rawTrending?.limit ?? adminDefaults.trendingMarkets.limit,
      window_hours: rawTrending?.window_hours ?? adminDefaults.trendingMarkets.window_hours,
      min_views: rawTrending?.min_views ?? adminDefaults.trendingMarkets.min_views,
      algorithm: rawTrending?.algorithm ?? adminDefaults.trendingMarkets.algorithm
    },
    newsIntegration: {
      enabled: rawNews?.enabled ?? adminDefaults.newsIntegration.enabled,
      provider: rawNews?.provider ?? adminDefaults.newsIntegration.provider,
      max_articles_per_market: rawNews?.max_articles_per_market ?? adminDefaults.newsIntegration.max_articles_per_market,
      ttl_minutes: rawNews?.ttl_minutes ?? adminDefaults.newsIntegration.ttl_minutes,
      allowed_domains: Array.isArray(rawNews?.allowed_domains) ? rawNews.allowed_domains : adminDefaults.newsIntegration.allowed_domains
    }
  };
}
