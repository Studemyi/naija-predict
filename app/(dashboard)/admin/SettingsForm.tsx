"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

interface SettingsFormProps {
  initialMaintenanceMode: boolean;
  initialHeroHeadline: string;
  initialHeroSubheadline: string;
  initialSiteName: string;
  initialFooterTagline: string;
  initialMetaDescription: string;
  initialAllowSignups: boolean;
  initialPrimaryColor: string | null;
  initialTrendingMarkets?: {
    enabled?: boolean;
    limit?: number;
    window_hours?: number;
    min_views?: number;
    algorithm?: "views" | "volume" | "views_and_volume";
  };
  initialNewsIntegration?: {
    enabled?: boolean;
    provider?: "third_party_api" | "custom_scraper";
    allowed_domains?: string[];
    max_articles_per_market?: number;
    ttl_minutes?: number;
  };
}

export function SettingsForm({
  initialMaintenanceMode,
  initialHeroHeadline,
  initialHeroSubheadline,
  initialSiteName,
  initialFooterTagline,
  initialMetaDescription,
  initialAllowSignups,
  initialPrimaryColor,
  initialTrendingMarkets,
  initialNewsIntegration
}: SettingsFormProps) {
  const router = useRouter();
  const [maintenanceMode, setMaintenanceMode] = useState(initialMaintenanceMode);
  const [heroHeadline, setHeroHeadline] = useState(initialHeroHeadline);
  const [heroSubheadline, setHeroSubheadline] = useState(initialHeroSubheadline);
  const [siteName, setSiteName] = useState(initialSiteName);
  const [footerTagline, setFooterTagline] = useState(initialFooterTagline);
  const [metaDescription, setMetaDescription] = useState(initialMetaDescription);
  const [allowSignups, setAllowSignups] = useState(initialAllowSignups);
  const [primaryColor, setPrimaryColor] = useState(initialPrimaryColor ?? "");
  const [trendingEnabled, setTrendingEnabled] = useState(initialTrendingMarkets?.enabled ?? true);
  const [trendingLimit, setTrendingLimit] = useState(initialTrendingMarkets?.limit ?? 4);
  const [trendingWindowHours, setTrendingWindowHours] = useState(initialTrendingMarkets?.window_hours ?? 24);
  const [trendingMinViews, setTrendingMinViews] = useState(initialTrendingMarkets?.min_views ?? 3);
  const [trendingAlgorithm, setTrendingAlgorithm] = useState<"views" | "volume" | "views_and_volume">(
    initialTrendingMarkets?.algorithm ?? "views"
  );
  const [newsEnabled, setNewsEnabled] = useState(initialNewsIntegration?.enabled ?? true);
  const [newsProvider, setNewsProvider] = useState<"third_party_api" | "custom_scraper">(
    initialNewsIntegration?.provider ?? "third_party_api"
  );
  const [newsMaxArticles, setNewsMaxArticles] = useState(initialNewsIntegration?.max_articles_per_market ?? 5);
  const [newsTtlMinutes, setNewsTtlMinutes] = useState(initialNewsIntegration?.ttl_minutes ?? 15);
  const [newsAllowedDomains, setNewsAllowedDomains] = useState(
    initialNewsIntegration?.allowed_domains?.join(", ") ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSaving(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maintenanceMode,
          heroHeadline,
          heroSubheadline,
          siteName,
          footerTagline,
          metaDescription,
          allowSignups,
          primaryColor: primaryColor.trim() || null,
          trendingMarkets: {
            enabled: trendingEnabled,
            limit: trendingLimit,
            window_hours: trendingWindowHours,
            min_views: trendingMinViews,
            algorithm: trendingAlgorithm
          },
          newsIntegration: {
            enabled: newsEnabled,
            provider: newsProvider,
            max_articles_per_market: newsMaxArticles,
            ttl_minutes: newsTtlMinutes,
            allowed_domains: newsAllowedDomains
              .split(",")
              .map((d) => d.trim())
              .filter((d) => d.length > 0)
          }
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update settings.");
      }

      setMessage("Settings saved.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="heading-subsection">Site controls</h2>
        <p className="text-[11px] text-gray-500 dark:text-gray-400">
          Toggle key behaviour and marketing copy from the dashboard.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          {message}
        </p>
      )}

      <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <label className="flex items-start gap-3 text-xs">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            <span className="block font-medium text-gray-800 dark:text-gray-200">
              Maintenance mode
            </span>
            <span className="block text-[11px] text-gray-500 dark:text-gray-400">
              When enabled, the marketing page can show a downtime banner and you
              can optionally gate new signups.
            </span>
          </span>
        </label>
      </div>

      <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <div className="mb-1 text-xs font-medium text-gray-800 dark:text-gray-200">
          Marketing hero copy
        </div>
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300">Headline</span>
          <input
            type="text"
            value={heroHeadline}
            onChange={(e) => setHeroHeadline(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            placeholder="Turn Naija news into winning predictions."
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300">Subheadline</span>
          <textarea
            value={heroSubheadline}
            onChange={(e) => setHeroSubheadline(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            rows={2}
            placeholder="Describe the core promise or value prop you want new users to see."
          />
        </label>
      </div>

      <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <div className="mb-1 text-xs font-medium text-gray-800 dark:text-gray-200">Site identity</div>
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300">Site name</span>
          <input
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            placeholder="Naija Predict"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300">Footer tagline</span>
          <input
            type="text"
            value={footerTagline}
            onChange={(e) => setFooterTagline(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            placeholder="Nigeria's prediction market"
          />
        </label>
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300">Meta description</span>
          <textarea
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            rows={2}
            placeholder="Default description for search engines"
          />
        </label>
      </div>

      <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <label className="flex items-start gap-3 text-xs">
          <input
            type="checkbox"
            checked={allowSignups}
            onChange={(e) => setAllowSignups(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            <span className="block font-medium text-gray-800 dark:text-gray-200">Allow signups</span>
            <span className="block text-[11px] text-gray-500 dark:text-gray-400">
              When disabled, signup links and CTAs can be hidden (e.g. closed beta).
            </span>
          </span>
        </label>
      </div>

      <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <label className="block space-y-1 text-xs">
          <span className="font-medium text-gray-700 dark:text-gray-300">Primary color (hex, e.g. #046313)</span>
          <input
            type="text"
            value={primaryColor}
            onChange={(e) => setPrimaryColor(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400"
            placeholder="#046313"
          />
        </label>
      </div>

      {/* Trending Markets Settings */}
      <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <div className="mb-2 text-xs font-medium text-gray-800 dark:text-gray-200">
          Trending markets
        </div>
        <label className="flex items-start gap-3 text-xs">
          <input
            type="checkbox"
            checked={trendingEnabled}
            onChange={(e) => setTrendingEnabled(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            <span className="block font-medium text-gray-800 dark:text-gray-200">
              Enable trending markets bento
            </span>
            <span className="block text-[11px] text-gray-500 dark:text-gray-400">
              Show most-visited markets in a bento-style section on the marketplace page.
            </span>
          </span>
        </label>
        {trendingEnabled && (
          <div className="ml-7 mt-2 space-y-2">
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Number of markets to show</span>
              <input
                type="number"
                min="1"
                max="10"
                value={trendingLimit}
                onChange={(e) => setTrendingLimit(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Time window (hours)</span>
              <input
                type="number"
                min="1"
                max="168"
                value={trendingWindowHours}
                onChange={(e) => setTrendingWindowHours(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Minimum views</span>
              <input
                type="number"
                min="1"
                value={trendingMinViews}
                onChange={(e) => setTrendingMinViews(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Algorithm</span>
              <select
                value={trendingAlgorithm}
                onChange={(e) => setTrendingAlgorithm(e.target.value as "views" | "volume" | "views_and_volume")}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              >
                <option value="views">Views only</option>
                <option value="volume">Volume only</option>
                <option value="views_and_volume">Views + Volume</option>
              </select>
            </label>
          </div>
        )}
      </div>

      {/* News Integration Settings */}
      <div className="space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
        <div className="mb-2 text-xs font-medium text-gray-800 dark:text-gray-200">
          News integration
        </div>
        <label className="flex items-start gap-3 text-xs">
          <input
            type="checkbox"
            checked={newsEnabled}
            onChange={(e) => setNewsEnabled(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            <span className="block font-medium text-gray-800 dark:text-gray-200">
              Enable news highlights
            </span>
            <span className="block text-[11px] text-gray-500 dark:text-gray-400">
              Automatically fetch and display relevant Nigerian news for each market.
            </span>
          </span>
        </label>
        {newsEnabled && (
          <div className="ml-7 mt-2 space-y-2">
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Provider</span>
              <select
                value={newsProvider}
                onChange={(e) => setNewsProvider(e.target.value as "third_party_api" | "custom_scraper")}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              >
                <option value="third_party_api">Third-party API (NewsAPI, GNews, etc.)</option>
                <option value="custom_scraper">Custom scraper (not yet implemented)</option>
              </select>
            </label>
            {newsProvider === "third_party_api" && (
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Note: Configure NEWS_API_KEY and NEWS_API_BASE_URL in your environment variables.
              </p>
            )}
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Max articles per market</span>
              <input
                type="number"
                min="1"
                max="10"
                value={newsMaxArticles}
                onChange={(e) => setNewsMaxArticles(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Cache TTL (minutes)</span>
              <input
                type="number"
                min="5"
                max="1440"
                value={newsTtlMinutes}
                onChange={(e) => setNewsTtlMinutes(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-medium text-gray-700 dark:text-gray-300">Allowed domains (comma-separated)</span>
              <textarea
                value={newsAllowedDomains}
                onChange={(e) => setNewsAllowedDomains(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                rows={2}
                placeholder="punchng.com, vanguardngr.com, channelstv.com"
              />
            </label>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm shadow-sm"
      >
        {saving ? "Saving..." : "Save settings"}
      </button>
    </form>
  );
}

