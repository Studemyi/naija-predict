"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { BehaviourSettings } from "@/lib/siteSettings";

interface BehaviourFormProps {
  initial: BehaviourSettings;
}

export function BehaviourForm({ initial }: BehaviourFormProps) {
  const router = useRouter();
  const [maintenanceMode, setMaintenanceMode] = useState(initial.maintenanceMode);
  const [allowSignups, setAllowSignups] = useState(initial.allowSignups);
  const [bannerEnabled, setBannerEnabled] = useState(initial.announcementBanner.enabled);
  const [bannerText, setBannerText] = useState(initial.announcementBanner.text);
  const [bannerLink, setBannerLink] = useState(initial.announcementBanner.link ?? "");
  const [featureTrending, setFeatureTrending] = useState(initial.featureTrending);
  const [featureNews, setFeatureNews] = useState(initial.featureNews);
  const [featureComments, setFeatureComments] = useState(initial.featureComments);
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
          allowSignups,
          announcementBanner: {
            enabled: bannerEnabled,
            text: bannerText.trim(),
            link: bannerLink.trim() || null
          },
          featureTrending,
          featureNews,
          featureComments
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to save.");
      }
      setMessage("Behaviour settings saved.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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
        <h2 className="heading-subsection">Access</h2>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">Maintenance mode</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">
              When enabled, the marketing page can show a downtime banner.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={allowSignups}
            onChange={(e) => setAllowSignups(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">Allow signups</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">
              When disabled, signup links and CTAs can be hidden (e.g. closed beta).
            </span>
          </span>
        </label>
      </div>

      <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
        <h2 className="heading-subsection">Announcement banner</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Optional site-wide message (e.g. on marketing or app shell when enabled).
        </p>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={bannerEnabled}
            onChange={(e) => setBannerEnabled(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200">Show announcement banner</span>
        </label>
        {bannerEnabled && (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Banner text</span>
              <input
                type="text"
                value={bannerText}
                onChange={(e) => setBannerText(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                placeholder="Site-wide message..."
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Link (optional)</span>
              <input
                type="url"
                value={bannerLink}
                onChange={(e) => setBannerLink(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                placeholder="https://..."
              />
            </label>
          </>
        )}
      </div>

      <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
        <h2 className="heading-subsection">Feature flags</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Toggle visibility of features site-wide. Off hides the feature from users.
        </p>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={featureTrending}
            onChange={(e) => setFeatureTrending(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200">Trending markets</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={featureNews}
            onChange={(e) => setFeatureNews(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200">News highlights</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={featureComments}
            onChange={(e) => setFeatureComments(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span className="text-sm font-medium text-gray-800 dark:text-gray-200">Comments</span>
        </label>
      </div>

      <button type="submit" disabled={saving} className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm">
        {saving ? "Saving..." : "Save behaviour"}
      </button>
    </form>
  );
}
