"use client";

import type { MarketOutcome } from "@/types/db";

interface OutcomeCardProps {
  outcome: MarketOutcome;
  outcomeIndex?: number;
  volumePct: number | null;
  totalStakeKobo: number;
  isSelected: boolean;
  onClick: () => void;
  disabled?: boolean;
}

/** Color styles for 2–5 outcomes. Yes/No get emerald/rose; others use palette. */
const CARD_STYLES = [
  "border-emerald-500 bg-emerald-50 hover:bg-emerald-100 dark:border-emerald-600 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 focus:ring-emerald-500",
  "border-rose-500 bg-rose-50 hover:bg-rose-100 dark:border-rose-600 dark:bg-rose-900/30 dark:hover:bg-rose-900/50 focus:ring-rose-500",
  "border-indigo-500 bg-indigo-50 hover:bg-indigo-100 dark:border-indigo-600 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 focus:ring-indigo-500",
  "border-amber-500 bg-amber-50 hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 focus:ring-amber-500",
  "border-teal-500 bg-teal-50 hover:bg-teal-100 dark:border-teal-600 dark:bg-teal-900/30 dark:hover:bg-teal-900/50 focus:ring-teal-500"
];

const PERCENT_COLORS = [
  "text-emerald-700 dark:text-emerald-400",
  "text-rose-700 dark:text-rose-400",
  "text-indigo-700 dark:text-indigo-400",
  "text-amber-700 dark:text-amber-400",
  "text-teal-700 dark:text-teal-400"
];

export function OutcomeCard({
  outcome,
  outcomeIndex = 0,
  volumePct,
  totalStakeKobo,
  isSelected,
  onClick,
  disabled
}: OutcomeCardProps) {
  const totalStakeNgn = totalStakeKobo / 100;
  const ariaLabel =
    volumePct != null
      ? `Select outcome: ${outcome.label}, ${volumePct}%`
      : `Select outcome: ${outcome.label}`;

  const styleIdx = outcomeIndex % CARD_STYLES.length;
  const baseStyle = CARD_STYLES[styleIdx];
  const selectedRing = "ring-4 ring-offset-2 shadow-lg scale-[1.02]";
  const selectedRingColors = [
    "ring-emerald-500/50 ring-offset-emerald-50 dark:ring-emerald-400/50 dark:ring-offset-gray-800",
    "ring-rose-500/50 ring-offset-rose-50 dark:ring-rose-400/50 dark:ring-offset-gray-800",
    "ring-indigo-500/50 ring-offset-indigo-50 dark:ring-indigo-400/50 dark:ring-offset-gray-800",
    "ring-amber-500/50 ring-offset-amber-50 dark:ring-amber-400/50 dark:ring-offset-gray-800",
    "ring-teal-500/50 ring-offset-teal-50 dark:ring-teal-400/50 dark:ring-offset-gray-800"
  ];
  const percentColor = PERCENT_COLORS[styleIdx];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={isSelected}
      className={`w-full rounded-xl border-2 px-4 py-3.5 text-left transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${baseStyle} ${
        isSelected ? `${selectedRing} ${selectedRingColors[styleIdx]}` : "hover:shadow-md hover:scale-[1.01]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-semibold text-gray-900 dark:text-gray-100 truncate">
            {outcome.label}
          </span>
          {volumePct != null && (
            <span className={`text-xs font-medium ${percentColor} opacity-80`}>
              {volumePct}% volume
            </span>
          )}
        </div>
        <div className="flex flex-col items-end shrink-0">
          <span className={`text-xl font-bold tabular-nums ${percentColor}`}>
            {outcome.odds}
          </span>
          {isSelected && (
            <span className="text-[10px] font-medium text-gray-600 dark:text-gray-400 mt-0.5">
              Selected
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
