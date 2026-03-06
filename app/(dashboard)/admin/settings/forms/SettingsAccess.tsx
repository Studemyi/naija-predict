"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

interface SettingsAccessProps {
  initialAllowSignups: boolean;
  initialMaintenanceMode: boolean;
}

export function SettingsAccess({
  initialAllowSignups,
  initialMaintenanceMode
}: SettingsAccessProps) {
  const router = useRouter();
  const [allowSignups, setAllowSignups] = useState(initialAllowSignups);
  const [maintenanceMode, setMaintenanceMode] = useState(initialMaintenanceMode);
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
        body: JSON.stringify({ allowSignups, maintenanceMode })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update settings.");
      }
      setMessage("Access settings saved.");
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
        Control who can sign up and whether the site shows a maintenance state.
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
      </div>
      <button type="submit" disabled={saving} className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm">
        {saving ? "Saving..." : "Save access settings"}
      </button>
    </form>
  );
}
