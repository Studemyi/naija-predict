"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  marketId: string;
  winningOutcomeId: string | null;
  label?: string;
  variant?: "primary" | "secondary";
  disabled?: boolean;
}

export function SettleMarketButton({
  marketId,
  winningOutcomeId,
  label,
  variant = "primary",
  disabled = false
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/markets/${marketId}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          winningOutcomeId
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to settle market.");
      }

      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1 text-[10px]">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading || disabled}
        className={
          variant === "secondary"
            ? "btn btn-secondary border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700 hover:bg-red-100"
            : "btn btn-primary px-3 py-1.5 text-xs"
        }
      >
        {loading
          ? "Processing..."
          : label ??
            (winningOutcomeId ? "Settle with this outcome" : "Void market")}
      </button>
      {error && <p className="text-[10px] text-red-600">{error}</p>}
    </div>
  );
}

