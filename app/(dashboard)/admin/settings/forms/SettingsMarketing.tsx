"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

interface SettingsMarketingProps {
  initialHeroHeadline: string;
  initialHeroSubheadline: string;
}

export function SettingsMarketing({
  initialHeroHeadline,
  initialHeroSubheadline
}: SettingsMarketingProps) {
  const router = useRouter();
  const [heroHeadline, setHeroHeadline] = useState(initialHeroHeadline);
  const [heroSubheadline, setHeroSubheadline] = useState(initialHeroSubheadline);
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
        body: JSON.stringify({ heroHeadline, heroSubheadline })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update settings.");
      }
      setMessage("Marketing copy saved.");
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
        Hero section on the marketing landing page. Shown to visitors before they sign up.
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
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Headline</span>
          <input
            type="text"
            value={heroHeadline}
            onChange={(e) => setHeroHeadline(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="Turn Naija news into winning predictions."
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Subheadline</span>
          <textarea
            value={heroSubheadline}
            onChange={(e) => setHeroSubheadline(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="Describe the core promise or value prop."
          />
        </label>
      </div>
      <button type="submit" disabled={saving} className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm">
        {saving ? "Saving..." : "Save marketing copy"}
      </button>
    </form>
  );
}
