"use client";

import { useState } from "react";
import Link from "next/link";
import type { Market } from "@/types/db";

export type StatsData = {
  totalUsers: number;
  totalMarkets: number;
  amountTraded: number;
  totalWinsCount: number;
  totalLossesCount: number;
  totalPendingCount: number;
  totalWinsPayout: number;
  totalLossesStake: number;
  totalVolume: number;
  pendingCount: number;
};

export type UserRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  phone: string | null;
  is_admin: boolean;
};

export type ActivityRow = {
  userId: string;
  staked: number;
  won: number;
  lost: number;
  pending: number;
  payoutWon: number;
};

export type PredRow = {
  id: string;
  user_id: string;
  market_id: string;
  userLabel: string;
  marketTitle: string;
  outcomeLabel: string;
  stake_amount: number;
  potential_payout: number;
  status: string;
  created_at: string;
};

export type WithdrawalRow = {
  id: string;
  user_id: string;
  amount: number;
  created_at: string;
};

export type MarketSummary = {
  id: string;
  title: string;
  status: string;
  predictionCount: number;
  volume: number;
};

export type DashboardStatsCardsProps = {
  stats: StatsData;
  users: UserRow[];
  markets: Market[];
  predictions: PredRow[];
  pendingWithdrawals: WithdrawalRow[];
  activityByUser: ActivityRow[];
  withdrawalUserMap: Record<string, { email: string | null; display_name: string | null }>;
  walletBalanceByUser: Record<string, number>;
  marketSummaries: MarketSummary[];
};

type CardId =
  | "users"
  | "markets"
  | "amount_traded"
  | "predictions"
  | "wins"
  | "losses"
  | "deposits"
  | "pending_withdrawals";

const CARD_CONFIG: { id: CardId; label: string; sublabel?: string }[] = [
  { id: "users", label: "Total users" },
  { id: "markets", label: "Total markets" },
  { id: "amount_traded", label: "Amount traded", sublabel: "Total stakes" },
  { id: "predictions", label: "Predictions" },
  { id: "wins", label: "Wins payout" },
  { id: "losses", label: "Losses (stake)" },
  { id: "deposits", label: "Deposits" },
  { id: "pending_withdrawals", label: "Pending withdrawals" }
];

function formatNgn(v: number) {
  return `₦${(v / 100).toLocaleString("en-NG")}`;
}

export function DashboardStatsCards({
  stats,
  users,
  markets,
  predictions,
  pendingWithdrawals,
  activityByUser,
  withdrawalUserMap,
  walletBalanceByUser,
  marketSummaries
}: DashboardStatsCardsProps) {
  const [selectedCard, setSelectedCard] = useState<CardId | null>(null);

  const getCardValue = (id: CardId) => {
    switch (id) {
      case "users":
        return stats.totalUsers.toLocaleString("en-NG");
      case "markets":
        return stats.totalMarkets.toLocaleString("en-NG");
      case "amount_traded":
        return formatNgn(stats.amountTraded);
      case "predictions":
        return `${stats.totalWinsCount}W / ${stats.totalLossesCount}L / ${stats.totalPendingCount}P`;
      case "wins":
        return formatNgn(stats.totalWinsPayout);
      case "losses":
        return formatNgn(stats.totalLossesStake);
      case "deposits":
        return formatNgn(stats.totalVolume);
      case "pending_withdrawals":
        return String(stats.pendingCount);
      default:
        return "—";
    }
  };

  const getCardClasses = (id: CardId) => {
    const base = "card flex cursor-pointer flex-col rounded-lg p-2 shadow transition-colors hover:ring-2 hover:ring-primary/50 focus:outline-none focus:ring-2 focus:ring-primary";
    const selected = selectedCard === id ? "ring-2 ring-primary" : "";
    const color =
      id === "wins" ? "text-green-700 dark:text-green-400" : id === "losses" ? "text-red-700 dark:text-red-400" : "text-gray-900 dark:text-gray-100";
    return `${base} ${selected} ${color}`;
  };

  const activity = activityByUser ?? [];
  const summaries = marketSummaries ?? [];
  const topUsersByStake = [...activity]
    .sort((a, b) => b.staked - a.staked)
    .slice(0, 5);
  const topMarketsByVolume = [...summaries]
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 5);
  const topWinners = [...activity]
    .filter((a) => a.payoutWon > 0)
    .sort((a, b) => b.payoutWon - a.payoutWon)
    .slice(0, 5);
  const recentPredictions = [...(predictions ?? [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  ).slice(0, 10);

  return (
    <div className="space-y-4">
      <section className="grid gap-2 md:grid-cols-4">
        {CARD_CONFIG.slice(0, 4).map(({ id, label, sublabel }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSelectedCard(selectedCard === id ? null : id)}
            aria-pressed={selectedCard === id}
            className={getCardClasses(id)}
          >
            <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {label}
            </p>
            <p className={`mt-0.5 text-lg font-semibold ${id === "predictions" ? "" : id === "wins" ? "text-green-700 dark:text-green-400" : id === "losses" ? "text-red-700 dark:text-red-400" : "text-gray-900 dark:text-gray-100"}`}>
              {getCardValue(id)}
            </p>
            {sublabel && (
              <p className="text-[10px] text-gray-500 dark:text-gray-400">{sublabel}</p>
            )}
          </button>
        ))}
      </section>
      <section className="grid gap-2 md:grid-cols-4">
        {CARD_CONFIG.slice(4, 8).map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSelectedCard(selectedCard === id ? null : id)}
            aria-pressed={selectedCard === id}
            className={getCardClasses(id)}
          >
            <p className="text-[10px] font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {label}
            </p>
            <p
              className={
                id === "wins"
                  ? "mt-0.5 text-lg font-semibold text-green-700 dark:text-green-400"
                  : id === "losses"
                    ? "mt-0.5 text-lg font-semibold text-red-700 dark:text-red-400"
                    : "mt-0.5 text-lg font-semibold text-gray-900 dark:text-gray-100"
              }
            >
              {getCardValue(id)}
            </p>
          </button>
        ))}
      </section>

      {selectedCard && (
        <div className="card rounded-lg border border-gray-200 p-4 dark:border-gray-700">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {CARD_CONFIG.find((c) => c.id === selectedCard)?.label} – Details
            </h3>
            <button
              type="button"
              onClick={() => setSelectedCard(null)}
              className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              Close
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto text-left text-[11px]">
            {selectedCard === "users" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">Top 5 users by stake volume</p>
                <ul className="space-y-1">
                  {[...users]
                    .sort(
                      (a, b) =>
                        (activityByUser.find((x) => x.userId === b.id)?.staked ?? 0) -
                        (activityByUser.find((x) => x.userId === a.id)?.staked ?? 0)
                    )
                    .reverse()
                    .slice(0, 5)
                    .map((u) => {
                      const act = activityByUser.find((a) => a.userId === u.id);
                      return (
                        <li key={u.id} className="flex justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                          <span>{u.display_name ?? u.email ?? u.id.slice(0, 8)}</span>
                          <span>{act ? formatNgn(act.staked) : "₦0"}</span>
                        </li>
                      );
                    })}
                </ul>
                <Link href="/admin/users" className="text-primary hover:underline">
                  View all users →
                </Link>
              </div>
            )}
            {selectedCard === "markets" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">Markets by volume</p>
                <ul className="space-y-1">
                  {topMarketsByVolume.map((m) => (
                    <li key={m.id} className="flex justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                      <span className="truncate max-w-[200px]" title={m.title}>{m.title}</span>
                      <span>{m.predictionCount} preds, {formatNgn(m.volume)}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/admin/markets" className="text-primary hover:underline">
                  View all markets →
                </Link>
              </div>
            )}
            {selectedCard === "amount_traded" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">Top markets by volume</p>
                <ul className="space-y-1">
                  {topMarketsByVolume.map((m) => (
                    <li key={m.id} className="flex justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                      <span className="truncate max-w-[200px]" title={m.title}>{m.title}</span>
                      <span>{formatNgn(m.volume)}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-gray-500 dark:text-gray-400">Recent predictions</p>
                <ul className="space-y-1">
                  {recentPredictions.slice(0, 5).map((p) => (
                    <li key={p.id} className="flex justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                      <span className="truncate max-w-[180px]" title={p.marketTitle}>{p.marketTitle}</span>
                      <span>{formatNgn(p.stake_amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {selectedCard === "predictions" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">
                  W: {stats.totalWinsCount} | L: {stats.totalLossesCount} | P: {stats.totalPendingCount}
                </p>
                <p className="text-gray-500 dark:text-gray-400">Recent predictions</p>
                <ul className="space-y-1">
                  {recentPredictions.slice(0, 5).map((p) => (
                    <li key={p.id} className="flex justify-between gap-2 rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                      <span className="truncate flex-1" title={p.marketTitle}>{p.marketTitle}</span>
                      <span className={`capitalize ${p.status === "won" ? "text-green-600 dark:text-green-400" : p.status === "lost" ? "text-red-600 dark:text-red-400" : "text-gray-500"}`}>
                        {p.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {selectedCard === "wins" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">Top winners by payout</p>
                <ul className="space-y-1">
                  {topWinners.map((a) => {
                    const u = users.find((x) => x.id === a.userId);
                    return (
                      <li key={a.userId} className="flex justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                        <span>{u?.display_name ?? u?.email ?? a.userId.slice(0, 8)}</span>
                        <span className="text-green-600 dark:text-green-400">{formatNgn(a.payoutWon)}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {selectedCard === "losses" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">Top users by lost stake</p>
                <ul className="space-y-1">
                  {topUsersByStake.filter((a) => a.lost > 0).slice(0, 5).map((a) => {
                    const u = users.find((x) => x.id === a.userId);
                    return (
                      <li key={a.userId} className="flex justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                        <span>{u?.display_name ?? u?.email ?? a.userId.slice(0, 8)}</span>
                        <span className="text-red-600 dark:text-red-400">{a.lost} lost</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {selectedCard === "deposits" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">Total successful deposits: {formatNgn(stats.totalVolume)}</p>
                <p className="text-gray-500 dark:text-gray-400">Deposit totals are aggregated from transaction history.</p>
              </div>
            )}
            {selectedCard === "pending_withdrawals" && (
              <div className="space-y-2">
                <p className="text-gray-500 dark:text-gray-400">Pending withdrawal requests</p>
                <ul className="space-y-1">
                  {pendingWithdrawals.slice(0, 10).map((t) => {
                    const u = withdrawalUserMap[t.user_id];
                    const balance = walletBalanceByUser[t.user_id] ?? 0;
                    return (
                      <li key={t.id} className="flex justify-between rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/50 dark:text-gray-300">
                        <span>{u?.email ?? u?.display_name ?? t.user_id.slice(0, 8)}</span>
                        <span>{formatNgn(t.amount)} (bal: {formatNgn(balance)})</span>
                      </li>
                    );
                  })}
                </ul>
                {pendingWithdrawals.length > 0 && (
                  <p className="text-gray-500 dark:text-gray-400">
                    View full table in Pending withdrawals section below.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
