"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";

interface WithdrawalActionsProps {
  transactionId: string;
}

export function WithdrawalActions({ transactionId }: WithdrawalActionsProps) {
  const router = useRouter();
  const [processing, setProcessing] = useState<"success" | "failed" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const updateStatus = async (status: "success" | "failed") => {
    setProcessing(status);
    setError(null);
    try {
      const res = await fetch(`/api/admin/transactions/${transactionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update withdrawal.");
      }

      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
      setProcessing(null);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1 text-sm">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => updateStatus("success")}
          disabled={processing !== null}
          className="btn btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-sm"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
          {processing === "success" ? "Marking..." : "Mark paid"}
        </button>
        <button
          type="button"
          onClick={() => updateStatus("failed")}
          disabled={processing !== null}
          className="btn btn-secondary inline-flex items-center gap-1.5 border-red-200 bg-red-50 px-3 py-1.5 text-sm text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
          {processing === "failed" ? "Marking..." : "Reject"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

