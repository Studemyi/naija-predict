"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { AdminSiteSettingsForm } from "@/lib/siteSettings";

interface SettingsTrendingProps {
  initial: AdminSiteSettingsForm["trendingMarkets"];
}

export function SettingsTrending({ initial }: SettingsTrendingProps) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [limit, setLimit] = useState(initial.limit);
  const [windowHours, setWindowHours] = useState(initial.window_hours);
  const [minViews, setMinViews] = useState(initial.min_views);
  const [algorithm, setAlgorithm] = useState<"views" | "volume" | "views_and_volume">(initial.algorithm);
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
          trendingMarkets: {
            enabled,
            limit,
            window_hours: windowHours,
            min_views: minViews,
            algorithm
          }
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update settings.");
      }
      setMessage("Trending settings saved.");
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
        Configure the trending markets bento on the marketplace page.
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
            <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">Enable trending markets</span>
            <span className="block text-xs text-gray-500 dark:text-gray-400">
              Show most-visited or high-volume markets in a bento section.
            </span>
          </span>
        </label>
        {enabled && (
          <>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Number of markets</span>
              <input
                type="number"
                min={1}
                max={10}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Time window (hours)</span>
              <input
                type="number"
                min={1}
                max={168}
                value={windowHours}
                onChange={(e) => setWindowHours(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Minimum views</span>
              <input
                type="number"
                min={1}
                value={minViews}
                onChange={(e) => setMinViews(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Algorithm</span>
              <select
                value={algorithm}
                onChange={(e) => setAlgorithm(e.target.value as "views" | "volume" | "views_and_volume")}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              >
                <option value="views">Views only</option>
                <option value="volume">Volume only</option>
                <option value="views_and_volume">Views + Volume</option>
              </select>
            </label>
          </>
        )}
      </div>
      <button type="submit" disabled={saving} className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm">
        {saving ? "Saving..." : "Save trending settings"}
      </button>
    </form>
  );
}
