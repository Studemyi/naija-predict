"use client";

import { useState } from "react";
import {
  Filter,
  Tag,
  BarChart2,
  User,
  Banknote,
  Calendar,
  Play,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { FILTER_VARIANT } from "./adminFilterConfig";

const iconSize = 16;

export type FilterBarVariant = "icons" | "collapsible" | "chips";

interface FilterSlotProps {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}

function FilterSlot({ icon, label, children }: FilterSlotProps) {
  return (
    <label
      className="flex items-center gap-2"
      title={label}
    >
      <span className="shrink-0 text-gray-500 dark:text-gray-400" aria-hidden>
        {icon}
      </span>
      {children}
    </label>
  );
}

interface AdminFilterBarProps {
  variant?: FilterBarVariant;
  children: React.ReactNode;
  /** For collapsible: button label when collapsed */
  collapsedLabel?: string;
}

export function AdminFilterBar({
  variant = FILTER_VARIANT,
  children,
  collapsedLabel = "Filters"
}: AdminFilterBarProps) {
  const [open, setOpen] = useState(true);

  if (variant === "collapsible") {
    return (
      <div className="rounded-lg border border-gray-200 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-800/50">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium text-gray-700 hover:bg-gray-100/80 dark:text-gray-300 dark:hover:bg-gray-700/50"
          aria-expanded={open}
        >
          <span className="flex items-center gap-2">
            <Filter size={iconSize} className="text-gray-500 dark:text-gray-400" />
            {collapsedLabel}
          </span>
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {open && (
          <div className="flex flex-wrap items-center gap-4 border-t border-gray-200 px-4 py-3 dark:border-gray-700">
            {children}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="admin-filters">
      <span className="admin-filters-heading flex items-center gap-2">
        <Filter size={iconSize} aria-hidden />
        Filters
      </span>
      {children}
    </div>
  );
}

/** Wraps a filter control with an icon + tooltip (for "icons" variant) */
export function FilterWithIcon({
  icon,
  label,
  children
}: {
  icon: "tag" | "chart" | "user" | "banknote" | "calendar" | "play";
  label: string;
  children: React.ReactNode;
}) {
  const Icon =
    icon === "tag"
      ? Tag
      : icon === "chart"
        ? BarChart2
        : icon === "user"
          ? User
          : icon === "banknote"
            ? Banknote
            : icon === "calendar"
              ? Calendar
              : Play;

  return (
    <FilterSlot icon={<Icon size={iconSize} />} label={label}>
      {children}
    </FilterSlot>
  );
}

/** Status as chips (for "chips" variant) */
export function StatusChips({
  value,
  onChange,
  options
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Status filter">
      {options.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            value === s
              ? "bg-primary text-white"
              : "bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
          }`}
        >
          {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
        </button>
      ))}
    </div>
  );
}
