"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface EditUserButtonProps {
  userId: string;
  email: string | null;
  displayName: string | null;
  phone: string | null;
  /** When true, only the modal is rendered (no trigger). Use with open + onOpenChange for dropdowns. */
  hideTrigger?: boolean;
  /** Controlled open state */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function EditUserButton({
  userId,
  email,
  displayName,
  phone,
  hideTrigger,
  open: controlledOpen,
  onOpenChange
}: EditUserButtonProps) {
  const router = useRouter();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;
  const [display_name, setDisplayName] = useState(displayName ?? "");
  const [phoneVal, setPhoneVal] = useState(phone ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpen = () => {
    setDisplayName(displayName ?? "");
    setPhoneVal(phone ?? "");
    setError(null);
    setOpen(true);
  };

  useEffect(() => {
    if (open) {
      setDisplayName(displayName ?? "");
      setPhoneVal(phone ?? "");
      setError(null);
    }
  }, [open, displayName, phone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: display_name.trim() || null,
          phone: phoneVal.trim() || null
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update user.");
      }

      setOpen(false);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={handleOpen}
          className="admin-btn"
        >
          Edit
        </button>
      )}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-title"
        >
          <div className="card mx-4 w-full max-w-md rounded-lg p-4 shadow-lg">
            <h2 id="edit-user-title" className="heading-subsection mb-3">
              Edit user
            </h2>
            <p className="mb-3 text-[11px] text-gray-500 dark:text-gray-400">{email ?? userId}</p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="edit-display-name" className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Display name
                </label>
                <input
                  id="edit-display-name"
                  type="text"
                  value={display_name}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                />
              </div>
              <div>
                <label htmlFor="edit-phone" className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Phone
                </label>
                <input
                  id="edit-phone"
                  type="text"
                  value={phoneVal}
                  onChange={(e) => setPhoneVal(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                />
              </div>
              {error && <p className="text-[11px] text-red-600">{error}</p>}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
