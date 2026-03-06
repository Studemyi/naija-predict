"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

type MarketStatus = "draft" | "open" | "closed" | "settled" | "voided";

interface Props {
  marketId: string;
  initialStatus: MarketStatus;
  initialClosesAt: string | null;
}

export function UpdateMarketStatusForm({
  marketId,
  initialStatus,
  initialClosesAt
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<MarketStatus>(initialStatus);
  const [closesAt, setClosesAt] = useState(
    initialClosesAt
      ? new Date(initialClosesAt).toISOString().slice(0, 16)
      : ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/markets/${marketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          closes_at: closesAt ? new Date(closesAt).toISOString() : null
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update market.");
      }

      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block space-y-1">
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Status</span>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as MarketStatus)}
          className={inputClass}
        >
        <option value="draft">Draft</option>
        <option value="open">Open</option>
        <option value="closed">Closed</option>
        <option value="settled" disabled>
          Settled (via button)
        </option>
        <option value="voided" disabled>
          Voided (via button)
        </option>
      </select>
      </label>
      <label className="block space-y-1">
        <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Closes at</span>
        <input
          type="datetime-local"
          value={closesAt}
          onChange={(e) => setClosesAt(e.target.value)}
          className={inputClass}
        />
      </label>
      <div className="flex items-center justify-between pt-1">
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary min-h-[36px] px-4 py-1.5 text-xs"
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </form>
  );
}

