"use client";

import Link from "next/link";
import { TaskTable, TaskTablePriority, TaskTableProgress } from "@/components/dashboard/TaskTable";
import { StatusSection } from "@/components/dashboard/StatusSection";
import type { Prediction, Market, MarketOutcome } from "@/types/db";

interface PredictionsTableByStatusProps {
  predictions: Prediction[];
  markets: Record<string, Market>;
  outcomes: Record<string, MarketOutcome>;
}

const STATUS_ORDER: Prediction["status"][] = ["pending", "won", "lost", "voided"];
const STATUS_VARIANT: Record<
  Prediction["status"],
  "orange" | "green" | "red" | "gray"
> = {
  pending: "orange",
  won: "green",
  lost: "red",
  voided: "gray"
};

export function PredictionsTableByStatus({
  predictions,
  markets,
  outcomes
}: PredictionsTableByStatusProps) {
  const byStatus = STATUS_ORDER.map((status) => ({
    status,
    items: predictions.filter((p) => p.status === status)
  }));

  return (
    <div className="space-y-6">
      {byStatus.map(
        ({ status, items }) =>
          items.length > 0 && (
            <StatusSection
              key={status}
              label={status.charAt(0).toUpperCase() + status.slice(1)}
              count={items.length}
              variant={STATUS_VARIANT[status]}
            >
              <div className="card overflow-hidden">
                <TaskTable
                  showCheckbox={false}
                  showAssignee={false}
                  showDueDate
                  showPriority
                  showProgress
                >
                  {items.map((p) => {
                    const market = markets[p.market_id];
                    const outcome = outcomes[p.market_outcome_id];
                    const href = market
                      ? `/markets/${market.slug ?? market.id}`
                      : "#";
                    const dueDate = market?.closes_at ?? p.created_at;
                    const progress =
                      p.status === "pending" ? 0 : p.status === "won" || p.status === "lost" ? 100 : 100;
                    return (
                      <tr key={p.id} className="dashboard-task-table-row">
                        <td className="w-10 py-3 pl-4 pr-2" />
                        <td className="min-w-[180px] py-3 pl-2 pr-4">
                          <Link
                            href={href}
                            className="font-medium text-gray-900 hover:underline dark:text-gray-100 dark:hover:underline"
                          >
                            {market?.title ?? "Unknown market"}
                          </Link>
                          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                            {outcome?.label ?? "—"}
                          </p>
                        </td>
                        <td className="min-w-[120px] py-3 px-4 text-gray-600 dark:text-gray-400">
                          ₦{(p.stake_amount / 100).toLocaleString("en-NG")} stake
                          {p.status === "won" && (
                            <> · ₦{(p.potential_payout / 100).toLocaleString("en-NG")} payout</>
                          )}
                        </td>
                        <td className="w-36 py-3 px-4 text-gray-600 dark:text-gray-400">
                          {new Date(dueDate).toLocaleDateString("en-NG", {
                            month: "long",
                            day: "numeric",
                            year: "numeric"
                          })}
                        </td>
                        <td className="w-24 py-3 px-4">
                          <TaskTablePriority level="normal" />
                        </td>
                        <td className="w-24 py-3 px-4">
                          <TaskTableProgress value={progress} />
                        </td>
                        <td className="w-20 py-3 pl-4 pr-4 text-right">
                          <Link
                            href={href}
                            className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
                            aria-label="View market"
                          >
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                            </svg>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </TaskTable>
              </div>
            </StatusSection>
          )
      )}
    </div>
  );
}
