"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ToggleAdminButtonProps {
  userId: string;
  isAdmin: boolean;
}

export function ToggleAdminButton({ userId, isAdmin }: ToggleAdminButtonProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_admin: !isAdmin })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update admin status.");
      }

      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1 text-[11px]">
      <button
        type="button"
        onClick={handleClick}
        disabled={saving}
        className="btn btn-secondary px-3 py-1.5 text-xs"
      >
        {saving ? "Saving..." : isAdmin ? "Remove admin" : "Make admin"}
      </button>
      {error && <p className="text-[10px] text-red-600">{error}</p>}
    </div>
  );
}

