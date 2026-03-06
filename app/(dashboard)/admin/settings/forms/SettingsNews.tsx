"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { AdminSiteSettingsForm } from "@/lib/siteSettings";

interface SettingsNewsProps {
  initial: AdminSiteSettingsForm["newsIntegration"];
}

export function SettingsNews({ initial }: SettingsNewsProps) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [provider, setProvider] = useState<"third_party_api" | "custom_scraper">(initial.provider);
  const [maxArticles, setMaxArticles] = useState(initial.max_articles_per_market);
  const [ttlMinutes, setTtlMinutes] = useState(initial.ttl_minutes);
  const [allowedDomains, setAllowedDomains] = useState(initial.allowed_domains.join(", "));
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
          newsIntegration: {
            enabled,
            provider,
            max_articles_per_market: maxArticles,
            ttl_minutes: ttlMinutes,
            allowed_domains: allowedDomains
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
      setMessage("News settings saved.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-gray-500 dark:text-gray-400">
        Configure how Nigerian news is fetched and displayed for each market.
      </p>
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
      <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">Enable news highlights</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">
              Automatically fetch and display relevant Nigerian news for each market.
            </span>
          </span>
        </label>
        {enabled && (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Provider</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as "third_party_api" | "custom_scraper")}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              >
                <option value="third_party_api">Third-party API (NewsAPI, GNews, etc.)</option>
                <option value="custom_scraper">Custom scraper (not yet implemented)</option>
              </select>
            </label>
            {provider === "third_party_api" && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Configure NEWS_API_KEY and NEWS_API_BASE_URL in your environment.
              </p>
            )}
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Max articles per market</span>
              <input
                type="number"
                min={1}
                max={10}
                value={maxArticles}
                onChange={(e) => setMaxArticles(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Cache TTL (minutes)</span>
              <input
                type="number"
                min={5}
                max={1440}
                value={ttlMinutes}
                onChange={(e) => setTtlMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Allowed domains (comma-separated)</span>
              <textarea
                value={allowedDomains}
                onChange={(e) => setAllowedDomains(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                placeholder="punchng.com, vanguardngr.com, channelstv.com"
              />
            </label>
          </>
        )}
      </div>
      <button type="submit" disabled={saving} className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm">
        {saving ? "Saving..." : "Save news settings"}
      </button>
    </form>
  );
}
