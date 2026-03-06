"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmModal } from "./ConfirmModal";

interface SuspendUserButtonProps {
  userId: string;
  suspended: boolean;
  isAdmin: boolean;
  hideTrigger?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function SuspendUserButton({ userId, suspended, isAdmin, hideTrigger, open: controlledOpen, onOpenChange }: SuspendUserButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [internalOpen, setInternalOpen] = useState(false);
  const confirmOpen = controlledOpen ?? internalOpen;
  const setConfirmOpen = onOpenChange ?? setInternalOpen;
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setConfirmOpen(false);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspended: !suspended })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to update user.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  if (isAdmin) return null;

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={loading}
          className="admin-btn"
        >
          {loading ? "..." : suspended ? "Unsuspend" : "Suspend"}
        </button>
      )}
      {error && <span className="text-[10px] text-red-600">{error}</span>}
      <ConfirmModal
        open={confirmOpen}
        title={suspended ? "Unsuspend user?" : "Suspend user?"}
        message={
          suspended
            ? "The user will be able to use the platform again."
            : "The user will be marked as suspended. You can unsuspend later."
        }
        confirmLabel={suspended ? "Unsuspend" : "Suspend"}
        variant="danger"
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
