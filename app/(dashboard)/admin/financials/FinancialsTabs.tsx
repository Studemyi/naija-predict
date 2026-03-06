"use client";

import { useState } from "react";
import type { WithdrawalMetadata } from "@/lib/nigerian-banks";
import { WithdrawalActions } from "../ApproveWithdrawalButtons";
import { AdminExportButtons } from "../AdminExportButtons";
import { AdminBadge } from "../AdminBadge";
import { AdminTableScrollWrapper } from "../AdminTableScrollWrapper";

function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const variant = s === "completed" || s === "success" ? "success" : s === "pending" ? "warning" : s === "failed" || s === "rejected" ? "danger" : "neutral";
  const label = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  return <AdminBadge variant={variant}>{label}</AdminBadge>;
}

type TransactionRow = {
  id: string;
  user_id: string;
  type: string;
  status: string;
  amount: number;
  created_at: string;
  userLabel?: string;
};

type PendingWithdrawalRow = TransactionRow & {
  balance?: number;
  metadata?: WithdrawalMetadata | Record<string, unknown>;
};

interface FinancialsTabsProps {
  pendingWithdrawals: PendingWithdrawalRow[];
  withdrawalUserMap: Record<string, { email: string | null; display_name: string | null }>;
  walletBalanceByUser: Record<string, number>;
  allWithdrawals: TransactionRow[];
  deposits: TransactionRow[];
  summary: {
    totalDeposits: number;
    totalWithdrawals: number;
    totalStakes: number;
    totalPayouts: number;
  };
}

const TABS = ["pending", "withdrawals", "deposits", "summary"] as const;

export function FinancialsTabs({
  pendingWithdrawals,
  withdrawalUserMap,
  walletBalanceByUser,
  allWithdrawals,
  deposits,
  summary
}: FinancialsTabsProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("pending");

  const formatNgn = (kobo: number) => `₦${(kobo / 100).toLocaleString("en-NG")}`;

  const getBankDisplay = (meta: PendingWithdrawalRow["metadata"]): { bank: string; accountNumber: string; accountName: string } => {
    if (!meta) return { bank: "—", accountNumber: "—", accountName: "—" };
    const m = meta as WithdrawalMetadata & { account_number?: string; bank_name?: string; bank_account?: string; account_name?: string };
    const hasStructured = typeof m?.account_number === "string";
    const bank = hasStructured ? m.bank_name : m.bank_account;
    const accountNumber = hasStructured ? m.account_number : undefined;
    const accountName = hasStructured ? m.account_name : undefined;
    return { bank: bank ?? "—", accountNumber: accountNumber ?? "—", accountName: accountName ?? "—" };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${
              tab === t
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            }`}
          >
            {t === "pending" ? "Pending withdrawals" : t === "withdrawals" ? "All withdrawals" : t === "deposits" ? "Deposits" : "Platform summary"}
          </button>
        ))}
        <div className="ml-auto">
          <AdminExportButtons />
        </div>
      </div>

      {tab === "pending" && (
        <div className="card overflow-hidden">
          <AdminTableScrollWrapper className="p-6">
            <table className="admin-table admin-table-streamlined min-w-[700px] text-left">
            <thead>
              <tr>
                <th>User</th>
                <th>Amount</th>
                <th>Balance</th>
                <th>Bank</th>
                <th>Account number</th>
                <th>Account name</th>
                <th>Requested</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingWithdrawals.length > 0 ? (
                pendingWithdrawals.map((t) => {
                  const u = withdrawalUserMap[t.user_id];
                  const balance = walletBalanceByUser[t.user_id] ?? 0;
                  const { bank, accountNumber, accountName } = getBankDisplay(t.metadata);
                  return (
                    <tr key={t.id}>
                      <td className="text-gray-900 dark:text-gray-100">{u?.email ?? u?.display_name ?? t.user_id.slice(0, 8)}</td>
                      <td className="font-medium">{formatNgn(t.amount)}</td>
                      <td>{formatNgn(balance)}</td>
                      <td className="max-w-[140px] truncate text-gray-600 dark:text-gray-400" title={bank}>{bank}</td>
                      <td className="font-mono text-gray-600 dark:text-gray-400">{accountNumber}</td>
                      <td className="max-w-[120px] truncate text-gray-600 dark:text-gray-400" title={accountName}>{accountName}</td>
                      <td className="text-gray-500 dark:text-gray-400 whitespace-nowrap">{new Date(t.created_at).toLocaleString("en-NG")}</td>
                      <td>
                        <WithdrawalActions transactionId={t.id} />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-500 dark:text-gray-400">
                    No pending withdrawals.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </AdminTableScrollWrapper>
        </div>
      )}

      {tab === "withdrawals" && (
        <div className="card overflow-hidden">
          <AdminTableScrollWrapper className="p-6">
            <table className="admin-table admin-table-streamlined min-w-[500px] text-left">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {allWithdrawals.length > 0 ? (
                allWithdrawals.map((t) => (
                  <tr key={t.id}>
                    <td className="font-mono text-gray-600 dark:text-gray-400">{t.user_id.slice(0, 8)}…</td>
                    <td className="font-medium">{formatNgn(t.amount)}</td>
                    <td><StatusBadge status={t.status} /></td>
                    <td className="text-gray-500 dark:text-gray-400 whitespace-nowrap">{new Date(t.created_at).toLocaleString("en-NG")}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-500 dark:text-gray-400">
                    No withdrawals.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </AdminTableScrollWrapper>
        </div>
      )}

      {tab === "deposits" && (
        <div className="card overflow-hidden">
          <AdminTableScrollWrapper className="p-6">
            <table className="admin-table admin-table-streamlined min-w-[500px] text-left">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {deposits.length > 0 ? (
                deposits.map((t) => (
                  <tr key={t.id}>
                    <td className="font-mono text-gray-600 dark:text-gray-400">{t.user_id.slice(0, 8)}…</td>
                    <td className="font-medium">{formatNgn(t.amount)}</td>
                    <td><StatusBadge status={t.status} /></td>
                    <td className="text-gray-500 dark:text-gray-400 whitespace-nowrap">{new Date(t.created_at).toLocaleString("en-NG")}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-500 dark:text-gray-400">
                    No deposits.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </AdminTableScrollWrapper>
        </div>
      )}

      {tab === "summary" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Total deposits</p>
            <p className="mt-1 text-xl font-semibold text-gray-900 dark:text-gray-100">{formatNgn(summary.totalDeposits)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Total withdrawals</p>
            <p className="mt-1 text-xl font-semibold text-gray-900 dark:text-gray-100">{formatNgn(summary.totalWithdrawals)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Total stakes</p>
            <p className="mt-1 text-xl font-semibold text-gray-900 dark:text-gray-100">{formatNgn(summary.totalStakes)}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-4 shadow dark:border-gray-700 dark:bg-gray-900">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">Total payouts (won)</p>
            <p className="mt-1 text-xl font-semibold text-gray-900 dark:text-gray-100">{formatNgn(summary.totalPayouts)}</p>
          </div>
        </div>
      )}
    </div>
  );
}
