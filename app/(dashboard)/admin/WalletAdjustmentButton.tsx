"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface WalletAdjustmentButtonProps {
  userId: string;
  userLabel: string;
  hideTrigger?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function WalletAdjustmentButton({ userId, userLabel, hideTrigger, open: controlledOpen, onOpenChange }: WalletAdjustmentButtonProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [amountNaira, setAmountNaira] = useState("");
  const [reason, setReason] = useState("");
  const [credit, setCredit] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = parseFloat(amountNaira);
    if (Number.isNaN(n) || n <= 0) {
      setError("Enter a valid positive amount (₦).");
      return;
    }
    const amountKobo = Math.round(n * 100);
    const finalAmount = credit ? amountKobo : -amountKobo;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/wallet-adjustment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount_kobo: finalAmount, reason: reason.trim() || undefined })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Adjustment failed.");
      setOpen(false);
      setAmountNaira("");
      setReason("");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (open) {
      setAmountNaira("");
      setReason("");
      setCredit(true);
      setError(null);
    }
  }, [open]);

  return (
    <>
      {!hideTrigger && (
        <button type="button" onClick={() => setOpen(true)} className="admin-btn">
          Wallet
        </button>
      )}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border border-gray-200 bg-white p-4 shadow-xl dark:border-gray-700 dark:bg-gray-900"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-adjustment-title"
          >
            <h2 id="wallet-adjustment-title" className="heading-subsection">
              Wallet adjustment — {userLabel}
            </h2>
            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              {error && (
                <p className="text-xs text-red-600">{error}</p>
              )}
              <label className="block">
                <span className="mb-1 block text-xs text-gray-600 dark:text-gray-400">Type</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCredit(true)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      credit ? "bg-primary text-white" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    Credit
                  </button>
                  <button
                    type="button"
                    onClick={() => setCredit(false)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                      !credit ? "bg-red-600 text-white" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    Debit
                  </button>
                </div>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-gray-600 dark:text-gray-400">Amount (₦)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amountNaira}
                  onChange={(e) => setAmountNaira(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                  placeholder="0.00"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-gray-600 dark:text-gray-400">Reason (optional)</span>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                  placeholder="e.g. Support refund"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium dark:border-gray-600 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn btn-primary rounded-lg px-3 py-1.5 text-sm"
                >
                  {saving ? "Applying..." : "Apply"}
                </button>
              </div>
            </form>
          </div>
        </>
      )}
    </>
  );
}
