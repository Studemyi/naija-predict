"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { VoidPredictionButton } from "./VoidPredictionButton";
import { ConfirmModal } from "../ConfirmModal";
import { AdminBadge } from "../AdminBadge";
import { AdminTableScrollWrapper } from "../AdminTableScrollWrapper";
import {
  AdminFilterBar,
  FilterWithIcon,
  StatusChips
} from "../AdminFilterBar";
import { FILTER_VARIANT } from "../adminFilterConfig";

export type PredictionRow = {
  id: string;
  user_id: string;
  userLabel: string;
  market_id: string;
  marketTitle: string;
  outcomeLabel: string;
  stake_amount: number;
  potential_payout: number;
  status: string;
  created_at: string;
};

interface AdminPredictionsTableProps {
  rows: PredictionRow[];
  markets: { id: string; title: string }[];
  userIds: { id: string; label: string }[];
}

const STATUS_OPTIONS = ["all", "pending", "won", "lost", "voided"];

export function AdminPredictionsTable({
  rows,
  markets,
  userIds
}: AdminPredictionsTableProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState("all");
  const [marketFilter, setMarketFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [minStakeKobo, setMinStakeKobo] = useState<string>("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = rows ?? [];
    if (statusFilter !== "all") {
      list = list.filter((r) => r.status === statusFilter);
    }
    if (marketFilter !== "all") {
      list = list.filter((r) => r.market_id === marketFilter);
    }
    if (userFilter !== "all") {
      list = list.filter((r) => r.user_id === userFilter);
    }
    const minStake = minStakeKobo ? Number(minStakeKobo) : 0;
    if (minStake > 0) {
      list = list.filter((r) => r.stake_amount >= minStake);
    }
    if (dateFrom) {
      list = list.filter((r) => r.created_at.slice(0, 10) >= dateFrom);
    }
    if (dateTo) {
      list = list.filter((r) => r.created_at.slice(0, 10) <= dateTo);
    }
    return list;
  }, [rows, statusFilter, marketFilter, userFilter, minStakeKobo, dateFrom, dateTo]);

  const pendingFiltered = useMemo(() => filtered.filter((r) => r.status === "pending"), [filtered]);
  const selectedPending = useMemo(
    () => pendingFiltered.filter((r) => selectedIds.has(r.id)),
    [pendingFiltered, selectedIds]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllPending = () => {
    if (selectedPending.length === pendingFiltered.length) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        pendingFiltered.forEach((r) => next.delete(r.id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        pendingFiltered.forEach((r) => next.add(r.id));
        return next;
      });
    }
  };

  const handleBulkVoid = async () => {
    if (selectedPending.length === 0) return;
    setBulkConfirmOpen(false);
    setBulkSaving(true);
    setBulkError(null);
    try {
      const res = await fetch("/api/admin/predictions/bulk-void", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedPending.map((r) => r.id) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Bulk void failed.");
      setSelectedIds((prev) => {
        const next = new Set(prev);
        selectedPending.forEach((r) => next.delete(r.id));
        return next;
      });
      router.refresh();
    } catch (err: unknown) {
      setBulkError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setBulkSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <AdminFilterBar variant={FILTER_VARIANT} collapsedLabel="Prediction filters">
        {FILTER_VARIANT === "chips" && (
          <StatusChips
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
          />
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
        <label className="flex items-center gap-2">
          {FILTER_VARIANT === "icons" ? (
            <FilterWithIcon icon="banknote" label="Min stake (₦)">
              <input
                type="number"
                min={0}
                step={100}
                value={minStakeKobo ? Number(minStakeKobo) / 100 : ""}
                onChange={(e) => setMinStakeKobo(e.target.value ? String(Number(e.target.value) * 100) : "")}
                placeholder="Any"
                className="admin-filters-input w-28"
              />
            </FilterWithIcon>
          ) : (
            <>
              <span className="admin-filters-label">Min stake (₦)</span>
              <input
                type="number"
                min={0}
                step={100}
                value={minStakeKobo ? Number(minStakeKobo) / 100 : ""}
                onChange={(e) => setMinStakeKobo(e.target.value ? String(Number(e.target.value) * 100) : "")}
                placeholder="Any"
                className="admin-filters-input w-28"
              />
            </>
          )}
        </label>
        <label className="flex items-center gap-2">
          {FILTER_VARIANT === "icons" ? (
            <FilterWithIcon icon="calendar" label="From date">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="admin-filters-input"
              />
            </FilterWithIcon>
          ) : (
            <>
              <span className="admin-filters-label">From</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="admin-filters-input"
              />
            </>
          )}
        </label>
        <label className="flex items-center gap-2">
          {FILTER_VARIANT === "icons" ? (
            <FilterWithIcon icon="calendar" label="To date">
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="admin-filters-input"
              />
            </FilterWithIcon>
          ) : (
            <>
              <span className="admin-filters-label">To</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="admin-filters-input"
              />
            </>
          )}
        </label>
        {pendingFiltered.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => setBulkConfirmOpen(true)}
              disabled={selectedPending.length === 0 || bulkSaving}
              className="admin-btn rounded-lg border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
            >
              {bulkSaving ? "Voiding…" : `Void selected (${selectedPending.length})`}
            </button>
            <button
              type="button"
              onClick={toggleSelectAllPending}
              className="admin-btn border-0 bg-transparent text-primary shadow-none hover:bg-primary/10 hover:underline dark:hover:bg-primary/20"
            >
              {selectedPending.length === pendingFiltered.length ? "Deselect all pending" : "Select all pending"}
            </button>
            {bulkError && <span className="text-sm text-red-600 dark:text-red-400">{bulkError}</span>}
          </>
        )}
      </AdminFilterBar>

      <ConfirmModal
        open={bulkConfirmOpen}
        title="Void selected predictions?"
        message={`This will void ${selectedPending.length} prediction(s) and refund each user's stake. This cannot be undone.`}
        confirmLabel="Void all"
        variant="danger"
        onConfirm={handleBulkVoid}
        onCancel={() => setBulkConfirmOpen(false)}
      />

      <div className="card overflow-hidden">
        <AdminTableScrollWrapper className="p-6">
          <table className="dashboard-task-table admin-table admin-table-streamlined min-w-[720px] text-left">
          <thead>
            <tr>
              <th className="w-8">
                {pendingFiltered.length > 0 && (
                  <input
                    type="checkbox"
                    checked={selectedPending.length === pendingFiltered.length && pendingFiltered.length > 0}
                    onChange={toggleSelectAllPending}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
                    aria-label="Select all pending"
                  />
                )}
              </th>
              <th>User</th>
              <th>Market</th>
              <th>Outcome</th>
              <th className="text-right">Stake</th>
              <th className="text-right">Payout</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? (
              filtered.map((r) => (
                <tr key={r.id}>
                  <td className="w-8">
                    {r.status === "pending" && (
                      <input
                        type="checkbox"
                        checked={selectedIds.has(r.id)}
                        onChange={() => toggleSelect(r.id)}
                        className="h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary"
                        aria-label={`Select prediction ${r.id}`}
                      />
                    )}
                  </td>
                  <td className="text-gray-900 dark:text-gray-100">{r.userLabel}</td>
                  <td className="max-w-[200px] truncate text-gray-700 dark:text-gray-300" title={r.marketTitle}>
                    {r.marketTitle}
                  </td>
                  <td>{r.outcomeLabel}</td>
                  <td className="text-right font-medium">
                    ₦{(r.stake_amount / 100).toLocaleString("en-NG")}
                  </td>
                  <td className="text-right">
                    ₦{(r.potential_payout / 100).toLocaleString("en-NG")}
                  </td>
                  <td>
                    <AdminBadge variant={r.status === "won" ? "success" : r.status === "pending" ? "warning" : r.status === "voided" ? "danger" : "neutral"}>
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </AdminBadge>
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
                    {r.status === "pending" && <VoidPredictionButton predictionId={r.id} />}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={9} className="py-8 text-center text-gray-500 dark:text-gray-400">
                  No predictions match the filters.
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
