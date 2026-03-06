"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

interface AppearanceFormProps {
  initialPrimaryColor: string | null;
  initialSecondaryColor: string | null;
  initialLogoLightUrl: string | null;
  initialLogoDarkUrl: string | null;
  initialFaviconUrl: string | null;
}

export function AppearanceForm({
  initialPrimaryColor,
  initialSecondaryColor,
  initialLogoLightUrl,
  initialLogoDarkUrl,
  initialFaviconUrl
}: AppearanceFormProps) {
  const router = useRouter();
  const [primaryColor, setPrimaryColor] = useState(initialPrimaryColor ?? "");
  const [secondaryColor, setSecondaryColor] = useState(initialSecondaryColor ?? "");
  const [logoLightUrl, setLogoLightUrl] = useState(initialLogoLightUrl ?? "");
  const [logoDarkUrl, setLogoDarkUrl] = useState(initialLogoDarkUrl ?? "");
  const [faviconUrl, setFaviconUrl] = useState(initialFaviconUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (primaryColor.trim() && !HEX_REGEX.test(primaryColor.trim())) {
      setError("Primary color must be a valid hex (e.g. #046313).");
      return;
    }
    if (secondaryColor.trim() && !HEX_REGEX.test(secondaryColor.trim())) {
      setError("Secondary color must be a valid hex.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          primaryColor: primaryColor.trim() || null,
          secondaryColor: secondaryColor.trim() || null,
          logoLightUrl: logoLightUrl.trim() || null,
          logoDarkUrl: logoDarkUrl.trim() || null,
          faviconUrl: faviconUrl.trim() || null
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to save.");
      }
      setMessage("Appearance settings saved.");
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
        <h2 className="heading-subsection">Colors</h2>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Primary (hex)</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="w-32 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              placeholder="#046313"
            />
            {primaryColor.trim() && HEX_REGEX.test(primaryColor.trim()) && (
              <span
                className="h-8 w-8 shrink-0 rounded border border-gray-300 dark:border-gray-600"
                style={{ backgroundColor: primaryColor.trim() }}
                aria-hidden
              />
            )}
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Secondary (hex)</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={secondaryColor}
              onChange={(e) => setSecondaryColor(e.target.value)}
              className="w-32 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              placeholder="#0f172a"
            />
            {secondaryColor.trim() && HEX_REGEX.test(secondaryColor.trim()) && (
              <span
                className="h-8 w-8 shrink-0 rounded border border-gray-300 dark:border-gray-600"
                style={{ backgroundColor: secondaryColor.trim() }}
                aria-hidden
              />
            )}
          </div>
        </label>
      </div>

      <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/50">
        <h2 className="heading-subsection">Logo URLs</h2>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Full URL to the image (e.g. from Supabase Storage or your CDN). Leave empty to use default site logos.
        </p>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Light background logo</span>
          <input
            type="url"
            value={logoLightUrl}
            onChange={(e) => setLogoLightUrl(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="https://..."
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Dark background logo</span>
          <input
            type="url"
            value={logoDarkUrl}
            onChange={(e) => setLogoDarkUrl(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="https://..."
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Favicon URL</span>
          <input
            type="url"
            value={faviconUrl}
            onChange={(e) => setFaviconUrl(e.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            placeholder="https://..."
          />
        </label>
      </div>

      <button type="submit" disabled={saving} className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm">
        {saving ? "Saving..." : "Save appearance"}
      </button>
    </form>
  );
}
