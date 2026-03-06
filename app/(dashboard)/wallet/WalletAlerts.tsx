"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const WITHDRAWAL_ERROR_MESSAGES: Record<string, string> = {
  insufficient_balance:
    "Insufficient balance. Your wallet balance is less than the requested amount.",
  min_withdrawal: "Minimum withdrawal is ₦1,000.",
  invalid_bank: "Please select a valid bank.",
  invalid_account: "Account number must be exactly 10 digits.",
  invalid_account_name: "Account name is required.",
  profile_error: "Unable to resolve your profile. Please try again."
};

export function WalletAlerts({
  depositStatus,
  depositPending,
  withdrawalError
}: {
  depositStatus: "success" | "failed" | null;
  depositPending?: boolean;
  withdrawalError: string | null;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!depositStatus && !depositPending && !withdrawalError) return;
    const t = setTimeout(() => {
      router.replace("/wallet", { scroll: false });
    }, 8000);
    return () => clearTimeout(t);
  }, [depositStatus, depositPending, withdrawalError, router]);

  const withdrawalMessage =
    withdrawalError && WITHDRAWAL_ERROR_MESSAGES[withdrawalError]
      ? WITHDRAWAL_ERROR_MESSAGES[withdrawalError]
      : withdrawalError
        ? "Your withdrawal request could not be submitted. Please try again."
        : null;

  if (!depositStatus && !depositPending && !withdrawalMessage) return null;

  return (
    <div className="space-y-2">
      {depositPending && (
        <div
          className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200"
          role="status"
        >
          Deposit is being processed. Your balance will update shortly.
        </div>
      )}
      {depositStatus === "success" && (
        <div
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
          role="status"
        >
          Deposit successful. Your wallet has been credited.
        </div>
      )}
      {depositStatus === "failed" && (
        <div
          className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
          role="alert"
        >
          Deposit could not be completed. If you were charged, contact support.
        </div>
      )}
      {withdrawalMessage && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
          role="alert"
        >
          {withdrawalMessage}
        </div>
      )}
    </div>
  );
}
