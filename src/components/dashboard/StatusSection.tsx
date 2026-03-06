"use client";

import { useState } from "react";

interface StatusSectionProps {
  label: string;
  count: number;
  /** Pill color variant */
  variant?: "orange" | "purple" | "green" | "red" | "gray";
  defaultExpanded?: boolean;
  children: React.ReactNode;
}

const variantStyles: Record<
  NonNullable<StatusSectionProps["variant"]>,
  string
> = {
  orange: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  purple: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200",
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  red: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
  gray: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
};

const dotColors: Record<
  NonNullable<StatusSectionProps["variant"]>,
  string
> = {
  orange: "bg-amber-500",
  purple: "bg-violet-500",
  green: "bg-emerald-500",
  red: "bg-red-500",
  gray: "bg-gray-500"
};

export function StatusSection({
  label,
  count,
  variant = "gray",
  defaultExpanded = true,
  children
}: StatusSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const styles = variantStyles[variant];
  const dot = dotColors[variant];

  return (
    <section className="dashboard-status-section">
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        className="flex w-full items-center justify-between gap-2 py-3 text-left"
        aria-expanded={expanded}
      >
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${styles}`}
        >
          <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden />
          {label}
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold dark:bg-black/20">
            {count}
          </span>
        </span>
        <span className="text-gray-500 dark:text-gray-400" aria-hidden>
          {expanded ? "▼" : "▶"}
        </span>
      </button>
      <div className="border-t border-gray-200 dark:border-gray-700" />
      {expanded ? children : null}
    </section>
  );
}
