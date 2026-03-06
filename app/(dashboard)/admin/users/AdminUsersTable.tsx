"use client";

import { useMemo, useState } from "react";
import { AdminBadge } from "../AdminBadge";
import { AdminFilterBar, StatusChips } from "../AdminFilterBar";
import { AdminTableScrollWrapper } from "../AdminTableScrollWrapper";
import { UserRowActions } from "../UserRowActions";
import { FILTER_VARIANT } from "../adminFilterConfig";

export type UserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  phone: string | null;
  is_admin: boolean;
  created_at: string;
  suspended_at: string | null;
};

export type ActivityRow = {
  staked: number;
  won: number;
  lost: number;
  pending: number;
  payoutWon: number;
};

interface AdminUsersTableProps {
  users: UserRow[];
  kycByUser: Record<string, string>;
  activityByUser: Record<string, ActivityRow>;
}

const STATUS_OPTIONS = ["all", "active", "suspended"] as const;

export function AdminUsersTable({
  users,
  kycByUser,
  activityByUser
}: AdminUsersTableProps) {
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    if (statusFilter === "all") return users;
    if (statusFilter === "active") return users.filter((u) => !u.suspended_at);
    return users.filter((u) => !!u.suspended_at);
  }, [users, statusFilter]);

  return (
    <div className="space-y-4">
      <AdminFilterBar variant={FILTER_VARIANT} collapsedLabel="User filters">
        <StatusChips
          value={statusFilter}
          onChange={setStatusFilter}
          options={STATUS_OPTIONS}
        />
      </AdminFilterBar>

      <div className="card overflow-hidden">
        <AdminTableScrollWrapper className="p-6">
          <table className="admin-table admin-table-streamlined min-w-[720px] text-left">
            <thead>
              <tr>
                <th>Email</th>
                <th>Display name</th>
                <th>Phone</th>
                <th>Joined</th>
                <th className="text-right">Staked (₦)</th>
                <th className="text-right">Won</th>
                <th className="text-right">Lost</th>
                <th className="text-right">Pending</th>
                <th>Status</th>
                <th>KYC</th>
                <th>Admin</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length > 0 ? (
                filtered.map((u) => {
                  const act = activityByUser[u.id];
                  const kyc = kycByUser[u.id] ?? "pending";
                  return (
                    <tr key={u.id}>
                      <td className="text-gray-900 dark:text-gray-100">{u.email ?? "—"}</td>
                      <td>{u.display_name ?? "—"}</td>
                      <td className="text-gray-600 dark:text-gray-400">{u.phone ?? "—"}</td>
                      <td className="text-gray-600 dark:text-gray-400 whitespace-nowrap">
                        {new Date(u.created_at).toLocaleDateString("en-NG", {
                          month: "short",
                          day: "numeric",
                          year: "numeric"
                        })}
                      </td>
                      <td className="text-right font-medium">
                        {act ? `₦${(act.staked / 100).toLocaleString("en-NG")}` : "0"}
                      </td>
                      <td className="text-right text-emerald-600 dark:text-emerald-400">{act?.won ?? 0}</td>
                      <td className="text-right text-red-600 dark:text-red-400">{act?.lost ?? 0}</td>
                      <td className="text-right text-gray-600 dark:text-gray-400">{act?.pending ?? 0}</td>
                      <td>
                        {u.suspended_at ? (
                          <AdminBadge variant="warning">Suspended</AdminBadge>
                        ) : (
                          <AdminBadge variant="neutral">Active</AdminBadge>
                        )}
                      </td>
                      <td>
                        {kyc === "verified" && <AdminBadge variant="success">Verified</AdminBadge>}
                        {kyc === "rejected" && <AdminBadge variant="danger">Rejected</AdminBadge>}
                        {kyc !== "verified" && kyc !== "rejected" && <AdminBadge variant="neutral">Pending</AdminBadge>}
                      </td>
                      <td>
                        {u.is_admin ? <AdminBadge variant="success">Yes</AdminBadge> : <AdminBadge variant="neutral">No</AdminBadge>}
                      </td>
                      <td>
                        <UserRowActions
                          userId={u.id}
                          email={u.email}
                          displayName={u.display_name}
                          phone={u.phone}
                          suspended={!!u.suspended_at}
                          isAdmin={u.is_admin}
                          kycStatus={kycByUser[u.id] ?? null}
                          userLabel={u.display_name || u.email || u.id.slice(0, 8)}
                        />
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-gray-500 dark:text-gray-400">
                    {users.length === 0 ? "No users yet." : "No users match the filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </AdminTableScrollWrapper>
      </div>
    </div>
  );
}
