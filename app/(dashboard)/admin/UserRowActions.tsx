"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { EditUserButton } from "./EditUserButton";
import { ResetPasswordButton } from "./ResetPasswordButton";
import { WalletAdjustmentButton } from "./WalletAdjustmentButton";
import { SuspendUserButton } from "./SuspendUserButton";

interface UserRowActionsProps {
  userId: string;
  email: string | null;
  displayName: string | null;
  phone: string | null;
  suspended: boolean;
  isAdmin: boolean;
  kycStatus: string | null;
  userLabel: string;
}

export function UserRowActions({
  userId,
  email,
  displayName,
  phone,
  suspended,
  isAdmin,
  kycStatus,
  userLabel
}: UserRowActionsProps) {
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [adminLoading, setAdminLoading] = useState(false);
  const [kycLoading, setKycLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [dropdownOpen]);

  const closeAnd = (fn: () => void) => {
    setDropdownOpen(false);
    fn();
  };

  const handleToggleAdmin = async () => {
    setAdminLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_admin: !isAdmin })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed to update.");
      router.refresh();
    } catch {
      // Error could be shown via toast
    } finally {
      setAdminLoading(false);
    }
  };

  const handleSetKyc = async (status: string) => {
    setKycLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/kyc`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      if (!res.ok) throw new Error("Failed to update KYC.");
      router.refresh();
    } catch {
      // Error could be shown via toast
    } finally {
      setKycLoading(false);
    }
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setDropdownOpen((v) => !v)}
        className="admin-btn inline-flex items-center gap-1.5"
        aria-expanded={dropdownOpen}
        aria-haspopup="true"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden />
        Actions
      </button>
      {dropdownOpen && (
        <div
          className="absolute right-0 top-full z-50 mt-1 min-w-[180px] rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-900"
          role="menu"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAnd(() => setEditOpen(true))}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Edit profile
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAnd(() => setResetOpen(true))}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Reset password
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAnd(() => setWalletOpen(true))}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Wallet adjustment
          </button>
          {!isAdmin && (
            <button
              type="button"
              role="menuitem"
              onClick={() => closeAnd(() => setSuspendOpen(true))}
              className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              {suspended ? "Unsuspend" : "Suspend"}
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAnd(handleToggleAdmin)}
            disabled={adminLoading}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800 disabled:opacity-60"
          >
            {adminLoading ? "..." : isAdmin ? "Remove admin" : "Make admin"}
          </button>
          <div className="my-1 border-t border-gray-200 dark:border-gray-700" />
          <div className="px-4 py-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">KYC</div>
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAnd(() => handleSetKyc("verified"))}
            disabled={kycLoading}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800 disabled:opacity-60"
          >
            Set KYC: Approved
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAnd(() => handleSetKyc("rejected"))}
            disabled={kycLoading}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800 disabled:opacity-60"
          >
            Set KYC: Rejected
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => closeAnd(() => handleSetKyc("pending"))}
            disabled={kycLoading}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800 disabled:opacity-60"
          >
            Set KYC: Pending
          </button>
        </div>
      )}

      <EditUserButton
        userId={userId}
        email={email}
        displayName={displayName}
        phone={phone}
        hideTrigger
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <ResetPasswordButton userId={userId} email={email} hideTrigger open={resetOpen} onOpenChange={setResetOpen} />
      <WalletAdjustmentButton userId={userId} userLabel={userLabel} hideTrigger open={walletOpen} onOpenChange={setWalletOpen} />
      <SuspendUserButton
        userId={userId}
        suspended={suspended}
        isAdmin={isAdmin}
        hideTrigger
        open={suspendOpen}
        onOpenChange={setSuspendOpen}
      />
    </div>
  );
}
