"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

interface SettingsGeneralProps {
  initialSiteName: string;
  initialFooterTagline: string;
  initialMetaDescription: string;
}

export function SettingsGeneral({
  initialSiteName,
  initialFooterTagline,
  initialMetaDescription
}: SettingsGeneralProps) {
  const router = useRouter();
  const [siteName, setSiteName] = useState(initialSiteName);
  const [footerTagline, setFooterTagline] = useState(initialFooterTagline);
  const [metaDescription, setMetaDescription] = useState(initialMetaDescription);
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
        body: JSON.stringify({ siteName, footerTagline, metaDescription })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update settings.");
      }
      setMessage("General settings saved.");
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
        Site identity and SEO. Used in the header, footer, and search results.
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
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Site name</span>
          <input
            type="text"
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="Naija Predict"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Footer tagline</span>
          <input
            type="text"
            value={footerTagline}
            onChange={(e) => setFooterTagline(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="Nigeria's prediction market"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Meta description</span>
          <textarea
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="Default description for search engines"
          />
        </label>
      </div>
      <button type="submit" disabled={saving} className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm">
        {saving ? "Saving..." : "Save general settings"}
      </button>
    </form>
  );
}
