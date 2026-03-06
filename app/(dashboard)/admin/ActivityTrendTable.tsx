"use client";

import { useState } from "react";

export type TrendRow = {
  day: string;
  count: number;
  volume: number;
  new_users: number;
  views: number;
};

export type PredictionDrillRow = {
  id: string;
  userLabel: string;
  marketTitle: string;
  outcomeLabel: string;
  stake_amount: number;
  created_at: string;
};

interface ActivityTrendTableProps {
  trendRows: TrendRow[];
  predictionsByDay: Record<string, PredictionDrillRow[]>;
}

export function ActivityTrendTable({ trendRows, predictionsByDay }: ActivityTrendTableProps) {
  const [openDay, setOpenDay] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[500px] text-left text-[11px]">
          <thead className="border-b text-gray-500 dark:border-gray-700 dark:text-gray-400">
            <tr>
              <th className="py-2">Date</th>
              <th className="py-2 text-right">Predictions</th>
              <th className="py-2 text-right">Volume (staked)</th>
              <th className="py-2 text-right">New users</th>
              <th className="py-2 text-right">Views</th>
              <th className="py-2 w-16">Actions</th>
            </tr>
          </thead>
          <tbody>
            {trendRows.map(({ day, count, volume, new_users, views }) => {
              const dayPredictions = predictionsByDay[day] ?? [];
              const hasPredictions = dayPredictions.length > 0;
              const isOpen = openDay === day;
              return (
                <tr key={day} className="border-b last:border-0 dark:border-gray-700">
                  <td className="py-2 text-gray-700 dark:text-gray-300">
                    {new Date(day + "T12:00:00").toLocaleDateString("en-NG", {
                      weekday: "short",
                      month: "short",
                      day: "numeric"
                    })}
                  </td>
                  <td className="py-2 text-right font-medium">{count}</td>
                  <td className="py-2 text-right">₦{(volume / 100).toLocaleString("en-NG")}</td>
                  <td className="py-2 text-right">{new_users}</td>
                  <td className="py-2 text-right">{views}</td>
                  <td className="py-2">
                    {hasPredictions ? (
                      <button
                        type="button"
                        onClick={() => setOpenDay(isOpen ? null : day)}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        {isOpen ? "Hide" : "View"}
                      </button>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {openDay && (predictionsByDay[openDay]?.length ?? 0) > 0 && (
        <div className="rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-800/50">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
              Predictions on {new Date(openDay + "T12:00:00").toLocaleDateString("en-NG")}
            </span>
            <button
              type="button"
              onClick={() => setOpenDay(null)}
              className="text-[11px] text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              Close
            </button>
          </div>
          <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b text-gray-500 dark:border-gray-700 dark:text-gray-400">
                <tr>
                  <th className="py-1">User</th>
                  <th className="py-1">Market</th>
                  <th className="py-1">Outcome</th>
                  <th className="py-1 text-right">Stake</th>
                  <th className="py-1">Time</th>
                </tr>
              </thead>
              <tbody>
                {predictionsByDay[openDay].map((p) => (
                  <tr key={p.id} className="border-b last:border-0 dark:border-gray-700">
                    <td className="py-1 text-gray-900 dark:text-gray-100">{p.userLabel}</td>
                    <td className="py-1 max-w-[180px] truncate text-gray-700 dark:text-gray-300" title={p.marketTitle}>
                      {p.marketTitle}
                    </td>
                    <td className="py-1">{p.outcomeLabel}</td>
                    <td className="py-1 text-right font-medium">
                      ₦{(p.stake_amount / 100).toLocaleString("en-NG")}
                    </td>
                    <td className="py-1 text-gray-500 dark:text-gray-400">
                      {new Date(p.created_at).toLocaleTimeString("en-NG", {
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
