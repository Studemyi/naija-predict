"use client";

import { useState, type ReactNode } from "react";

interface DashboardSectionProps {
  title: string;
  count?: number | null;
  action?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
}

function slugify(title: string): string {
  return title.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

export function DashboardSection({
  title,
  count,
  action,
  defaultOpen = false,
  children
}: DashboardSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = `dashboard-section-${slugify(title)}`;

  return (
    <div className="border-b border-gray-200 last:border-b-0 dark:border-gray-700">
      <h2 id={id} className="sr-only">
        {title}
      </h2>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 py-2.5 pr-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50"
        aria-expanded={open}
        aria-labelledby={id}
      >
        <span className="flex items-center gap-2">
          <span
            className={`inline-flex shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
            aria-hidden
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-gray-500 dark:text-gray-400"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </span>
          <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</span>
          {count != null && (
            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-medium text-gray-700 dark:bg-gray-700 dark:text-gray-300">
              {count}
            </span>
          )}
        </span>
        {action && <span className="shrink-0" onClick={(e) => e.stopPropagation()}>{action}</span>}
      </button>
      {open && <div className="pb-3 pt-0">{children}</div>}
    </div>
  );
}
