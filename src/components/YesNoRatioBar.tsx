"use client";

import type { RatioPct } from "@/lib/ratioPct";

interface OutcomeRatioBarProps {
  /** Outcome label + percentage pairs. Supports 2–5 outcomes with arbitrary labels. */
  ratioPct: RatioPct | null | undefined;
  /** Optional: override container spacing */
  className?: string;
}

/** When one outcome reaches this, treat as 100% to avoid a stray sliver. */
const UNANIMOUS_THRESHOLD = 99;

/** Flat colors for 2–5 outcomes: Polymarket-style minimal palette. */
const OUTCOME_COLORS = [
  "bg-emerald-500 dark:bg-emerald-600",
  "bg-rose-500 dark:bg-rose-600",
  "bg-indigo-500 dark:bg-indigo-600",
  "bg-amber-500 dark:bg-amber-600",
  "bg-teal-500 dark:bg-teal-600"
];

/**
 * Polymarket-style outcome ratio bar: thin horizontal bar with flat segment colors,
 * labels and percentages shown below. Supports 2–5 outcomes.
 */
export function YesNoRatioBar({ ratioPct, className = "" }: OutcomeRatioBarProps) {
  if (!ratioPct || ratioPct.length < 2) return null;

  const total = ratioPct.reduce((s, x) => s + x.pct, 0);
  if (total === 0) return null;

  const normalized = ratioPct.map((x) => {
    let pct = Math.round((x.pct / total) * 100);
    return { label: x.label, pct };
  });

  const hasUnanimous = normalized.some((x) => x.pct >= UNANIMOUS_THRESHOLD);
  const segments = hasUnanimous
    ? normalized.map((x) => ({
        label: x.label,
        pct: x.pct >= UNANIMOUS_THRESHOLD ? 100 : 0
      }))
    : normalized;

  return (
    <div className={className || "mt-1.5"} role="img" aria-label={segments.map((s) => `${s.label} ${s.pct}%`).join(", ")}>
      <div className="flex h-1.5 w-full min-w-0 overflow-hidden rounded-sm bg-gray-200 dark:bg-gray-700">
        {segments.map((seg, i) =>
          seg.pct > 0 ? (
            <div
              key={`${seg.label}-${i}`}
              className={`min-w-0 shrink ${OUTCOME_COLORS[i % OUTCOME_COLORS.length]}`}
              style={{ width: `${seg.pct}%` }}
            />
          ) : null
        )}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-gray-600 dark:text-gray-400">
        {segments.map((seg, i) => (
          <span key={`${seg.label}-${i}`} className="flex items-center gap-1">
            <span
              className={`inline-block h-1.5 w-1.5 shrink-0 rounded-sm ${OUTCOME_COLORS[i % OUTCOME_COLORS.length]}`}
              aria-hidden
            />
            <span>
              {seg.label} {seg.pct}%
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
