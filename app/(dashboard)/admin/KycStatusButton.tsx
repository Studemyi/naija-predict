"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface KycStatusButtonProps {
  userId: string;
  status: string | null;
  onStatusChange?: () => void;
}

export function KycStatusButton({ userId, status: initialStatus, onStatusChange }: KycStatusButtonProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus ?? "pending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateStatus = async (newStatus: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/kyc`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Update failed.");
      setStatus(newStatus);
      onStatusChange?.();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  const label = status === "verified" ? "Verified" : status === "rejected" ? "Rejected" : "Pending";
  const color =
    status === "verified"
      ? "text-emerald-600 dark:text-emerald-400"
      : status === "rejected"
        ? "text-red-600 dark:text-red-400"
        : "text-gray-500 dark:text-gray-400";

  return (
    <div className="flex flex-col gap-0.5">
      <span className={`text-[11px] font-medium ${color}`}>{label}</span>
      <div className="flex flex-wrap gap-1">
        {status !== "verified" && (
          <button
            type="button"
            onClick={() => updateStatus("verified")}
            disabled={loading}
            className="rounded px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
          >
            Approve
          </button>
        )}
        {status !== "rejected" && (
          <button
            type="button"
            onClick={() => updateStatus("rejected")}
            disabled={loading}
            className="rounded px-1.5 py-0.5 text-[10px] font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
          >
            Reject
          </button>
        )}
        {status !== "pending" && (
          <button
            type="button"
            onClick={() => updateStatus("pending")}
            disabled={loading}
            className="rounded px-1.5 py-0.5 text-[10px] font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Reset
          </button>
        )}
      </div>
      {error && <span className="text-[10px] text-red-600">{error}</span>}
    </div>
  );
}
