"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Market } from "@/types/db";

const CATEGORIES = ["all", "sports", "politics", "entertainment", "finance", "other"];
const STATUSES = ["all", "draft", "open", "closed", "settled", "voided"];

interface RecentMarketsSectionProps {
  markets: Market[];
}

export function RecentMarketsSection({ markets }: RecentMarketsSectionProps) {
  const router = useRouter();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("open");

  const filtered = useMemo(() => {
    return (markets ?? []).filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      return true;
    });
  }, [markets, categoryFilter, statusFilter]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-[11px]">
          <span className="text-gray-500 dark:text-gray-400">Category</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-[11px] dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === "all" ? "All" : c.charAt(0).toUpperCase() + c.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-[11px]" title="Open by default. Use All or closed/settled to view historical predictions.">
          <span className="text-gray-500 dark:text-gray-400">Status</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-[11px] dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
            aria-describedby="admin-status-hint"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <span id="admin-status-hint" className="sr-only">Default is Open. Choose All or closed/settled to view closed and historical predictions.</span>
      </div>
      <table className="w-full text-left text-[11px]">
        <thead className="border-b text-gray-500 dark:border-gray-700 dark:text-gray-400">
          <tr>
            <th className="py-2">Title</th>
            <th className="py-2">Category</th>
            <th className="py-2">Status</th>
            <th className="py-2">Closes</th>
          </tr>
        </thead>
        <tbody>
          {filtered.length > 0 ? (
            filtered.map((m) => (
              <tr
                key={m.id}
                role="button"
                tabIndex={0}
                onClick={() => router.push(`/admin/markets?edit=${m.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    router.push(`/admin/markets?edit=${m.id}`);
                  }
                }}
                className="cursor-pointer border-b last:border-0 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-700 dark:hover:bg-gray-800 dark:focus:bg-gray-800"
              >
                <td className="py-2">
                  <span className="text-xs font-medium text-primary">{m.title}</span>
                </td>
                <td className="py-2 text-[11px] capitalize text-gray-700 dark:text-gray-300">{m.category}</td>
                <td className="py-2 text-[11px] capitalize text-gray-700 dark:text-gray-300">{m.status}</td>
                <td className="py-2 text-[11px] text-gray-500 dark:text-gray-400">
                  {m.closes_at ? new Date(m.closes_at).toLocaleDateString("en-NG") : "-"}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4} className="py-2 text-[11px] text-gray-500 dark:text-gray-400">
                No markets match the filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
