"use client";

import { useMemo, useState } from "react";
import { AdminBadge } from "../AdminBadge";
import { AdminTableScrollWrapper } from "../AdminTableScrollWrapper";
import {
  AdminFilterBar,
  FilterWithIcon,
  StatusChips
} from "../AdminFilterBar";
import { FILTER_VARIANT } from "../adminFilterConfig";

export type AdminCommentRow = {
  id: string;
  user_id: string;
  userLabel: string;
  market_id: string;
  marketTitle: string;
  marketStatus?: string;
  body: string;
  status: "visible" | "hidden" | "deleted" | string;
  created_at: string;
  moderated_by_label?: string | null;
  moderation_reason?: string | null;
};

interface AdminCommentsTableProps {
  rows: AdminCommentRow[];
  markets: { id: string; title: string }[];
  userIds: { id: string; label: string }[];
}

const STATUS_OPTIONS = ["all", "visible", "hidden", "deleted"];

export function AdminCommentsTable({
  rows,
  markets,
  userIds
}: AdminCommentsTableProps) {
  const [statusFilter, setStatusFilter] = useState("all");
  const [marketFilter, setMarketFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [openMarketsOnly, setOpenMarketsOnly] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = rows ?? [];
    if (openMarketsOnly) {
      list = list.filter((r) => (r.marketStatus ?? "closed") === "open");
    }
    if (statusFilter !== "all") {
      list = list.filter((r) => r.status === statusFilter);
    }
    if (marketFilter !== "all") {
      list = list.filter((r) => r.market_id === marketFilter);
    }
    if (userFilter !== "all") {
      list = list.filter((r) => r.user_id === userFilter);
    }
    return list;
  }, [rows, openMarketsOnly, statusFilter, marketFilter, userFilter]);

  async function performAction(
    row: AdminCommentRow,
    action: "hide" | "delete" | "edit"
  ) {
    setError(null);
    let reason: string | undefined;
    let newBody: string | undefined;

    if (action === "hide") {
      if (!confirm("Hide this comment from regular users?")) return;
      reason =
        window.prompt("Optional: add a moderation reason (shown in admin only).") ??
        undefined;
    } else if (action === "delete") {
      if (!confirm("Delete this comment? This action cannot be easily undone."))
        return;
      reason =
        window.prompt("Optional: add a moderation reason (shown in admin only).") ??
        undefined;
    } else if (action === "edit") {
      newBody =
        window.prompt("Edit comment text:", row.body) ?? row.body ?? undefined;
      if (!newBody || newBody.trim().length === 0) {
        return;
      }
      reason =
        window.prompt(
          "Optional: add a note explaining this edit (shown in admin only)."
        ) ?? undefined;
    }

    setSavingId(row.id);
    try {
      const res = await fetch(`/api/admin/comments/${row.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          reason: reason && reason.trim().length > 0 ? reason.trim() : undefined,
          body: newBody?.trim()
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const msg = data?.error ?? (res.status === 401 ? "Session expired. Please log in again." : res.status === 403 ? "You do not have permission to moderate comments." : "Failed to update comment.");
        throw new Error(msg);
      }

      // Refresh the page to pick up latest data + realtime will update market pages
      window.location.reload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <AdminFilterBar variant={FILTER_VARIANT} collapsedLabel="Comment filters">
        {FILTER_VARIANT === "chips" && (
          <StatusChips
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
          />
        )}
        {FILTER_VARIANT === "icons" ? (
          <FilterWithIcon icon="play" label="Open predictions only">
            <input
              type="checkbox"
              checked={openMarketsOnly}
              onChange={(e) => setOpenMarketsOnly(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
          </FilterWithIcon>
        ) : (
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={openMarketsOnly}
              onChange={(e) => setOpenMarketsOnly(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <span>Open predictions only</span>
          </label>
        )}
        {FILTER_VARIANT !== "chips" && (
          <label className="flex items-center gap-2">
            {FILTER_VARIANT === "icons" ? (
              <FilterWithIcon icon="tag" label="Status">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="admin-filters-input"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s === "all" ? "All" : s}
                    </option>
                  ))}
                </select>
              </FilterWithIcon>
            ) : (
              <>
                <span className="admin-filters-label">Status</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="admin-filters-input"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s === "all" ? "All" : s}
                    </option>
                  ))}
                </select>
              </>
            )}
          </label>
        )}
        <label className="flex items-center gap-2">
          {FILTER_VARIANT === "icons" ? (
            <FilterWithIcon icon="chart" label="Market">
              <select
                value={marketFilter}
                onChange={(e) => setMarketFilter(e.target.value)}
                className="admin-filters-input min-w-[180px]"
              >
                <option value="all">All</option>
                {markets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title.length > 45 ? m.title.slice(0, 42) + "..." : m.title}
                  </option>
                ))}
              </select>
            </FilterWithIcon>
          ) : (
            <>
              <span className="admin-filters-label">Market</span>
              <select
                value={marketFilter}
                onChange={(e) => setMarketFilter(e.target.value)}
                className="admin-filters-input min-w-[180px]"
              >
                <option value="all">All</option>
                {markets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title.length > 45 ? m.title.slice(0, 42) + "..." : m.title}
                  </option>
                ))}
              </select>
            </>
          )}
        </label>
        <label className="flex items-center gap-2">
          {FILTER_VARIANT === "icons" ? (
            <FilterWithIcon icon="user" label="User">
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="admin-filters-input min-w-[160px]"
              >
                <option value="all">All</option>
                {userIds.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label.length > 35 ? u.label.slice(0, 32) + "..." : u.label}
                  </option>
                ))}
              </select>
            </FilterWithIcon>
          ) : (
            <>
              <span className="admin-filters-label">User</span>
              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                className="admin-filters-input min-w-[160px]"
              >
                <option value="all">All</option>
                {userIds.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label.length > 35 ? u.label.slice(0, 32) + "..." : u.label}
                  </option>
                ))}
              </select>
            </>
          )}
        </label>
        {error && (
          <div className="flex w-full basis-full items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
            <span role="alert">{error}</span>
            <button
              type="button"
              onClick={() => setError(null)}
              className="ml-auto shrink-0 rounded px-2 py-0.5 text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/40"
              aria-label="Dismiss error"
            >
              Dismiss
            </button>
          </div>
        )}
      </AdminFilterBar>

      <div className="card overflow-hidden">
        <AdminTableScrollWrapper className="p-6">
          <table className="admin-table admin-table-streamlined min-w-[900px] text-left">
          <thead>
            <tr>
              <th>User</th>
              <th>Market</th>
              <th>Comment</th>
              <th>Status</th>
              <th>Moderation</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? (
              filtered.map((r) => (
                <tr key={r.id}>
                  <td className="max-w-[160px] text-gray-900 dark:text-gray-100">
                    {r.userLabel}
                  </td>
                  <td
                    className="max-w-[220px] truncate text-gray-700 dark:text-gray-300"
                    title={r.marketTitle}
                  >
                    {r.marketTitle}
                  </td>
                  <td className="max-w-[280px] text-gray-800 dark:text-gray-100">
                    {r.body.length > 140 ? r.body.slice(0, 137) + "..." : r.body}
                  </td>
                  <td>
                    <AdminBadge
                      variant={
                        r.status === "visible"
                          ? "success"
                          : r.status === "hidden"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </AdminBadge>
                  </td>
                  <td className="max-w-[200px] text-gray-600 dark:text-gray-300">
                    {r.moderated_by_label ? (
                      <div className="space-y-0.5">
                        <div>
                          <span className="font-semibold">By:</span>{" "}
                          {r.moderated_by_label}
                        </div>
                        {r.moderation_reason && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {r.moderation_reason.length > 120
                              ? r.moderation_reason.slice(0, 117) + "..."
                              : r.moderation_reason}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs italic text-gray-400 dark:text-gray-500">
                        None
                      </span>
                    )}
                  </td>
                  <td className="text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {new Date(r.created_at).toLocaleString("en-NG", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => performAction(r, "hide")}
                        className="admin-btn rounded-md px-2 py-1 text-amber-700 hover:bg-amber-50 disabled:opacity-60 dark:text-amber-300 dark:hover:bg-amber-900/30"
                      >
                        Hide
                      </button>
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => performAction(r, "edit")}
                        className="admin-btn rounded-md px-2 py-1 disabled:opacity-60"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => performAction(r, "delete")}
                        className="admin-btn rounded-md px-2 py-1 text-red-700 hover:bg-red-50 disabled:opacity-60 dark:text-red-300 dark:hover:bg-red-900/30"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={7}
                  className="py-8 text-center text-gray-500 dark:text-gray-400"
                >
                  No comments match the filters.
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

