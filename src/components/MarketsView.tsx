"use client";

import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import { computeRatioPct } from "@/lib/ratioPct";
import type { Market, MarketOutcome } from "@/types/db";
import { MarketCardActions } from "@/components/MarketCardActions";
import { YesNoRatioBar } from "@/components/YesNoRatioBar";

const CATEGORY_LABELS: Record<string, string> = {
  politics: "Politics",
  finance: "Finance",
  entertainment: "Entertainment",
  other: "Other",
  sports: "Sports",
};

function formatTag(tag: string): string {
  return tag.replace(/_/g, " ");
}

/* Filter row icons */
function IconCategory({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  );
}
function IconTag({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
      <path d="M7 7h.01" />
    </svg>
  );
}
function IconSort({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m3 16 4 4 4-4" />
      <path d="M7 20V4" />
      <path d="m21 8-4-4-4 4" />
      <path d="M17 4v16" />
    </svg>
  );
}
function IconTrending({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}
function IconChevronDown({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
function IconCheck({ className }: { className?: string }) {
  return (
    <svg className={className} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export type VolumeByOutcome = { outcomeId: string; label: string; volume: number }[];

export interface MarketsViewProps {
  markets: Market[];
  outcomesByMarketId?: Record<string, MarketOutcome[]>;
  volumeByMarketId?: Record<string, VolumeByOutcome>;
  userPredictionByMarketId?: Record<
    string,
    { outcomeLabel: string; status: string }
  >;
}

const SORT_OPTIONS = [
  { value: "closing-soon", label: "Closing soon" },
  { value: "closing-latest", label: "Closing latest" },
  { value: "title-az", label: "Title A–Z" },
  { value: "title-za", label: "Title Z–A" },
] as const;

// Filter Chip Component
function FilterChip({
  label,
  isActive,
  onClick,
  icon,
  ariaLabel
}: {
  label: string;
  isActive: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel || `Filter by ${label}`}
      aria-pressed={isActive}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${
        isActive
          ? "bg-primary text-white shadow-sm dark:bg-primary dark:text-white"
          : "border border-gray-300 bg-white text-gray-700 hover:border-primary/50 hover:bg-primary/5 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-primary/40 dark:hover:bg-primary/5"
      }`}
    >
      {isActive && <IconCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />}
      {icon && !isActive && <span className="h-3.5 w-3.5 shrink-0">{icon}</span>}
      <span>{label}</span>
    </button>
  );
}

export function MarketsView({
  markets,
  outcomesByMarketId = {},
  volumeByMarketId = {},
  userPredictionByMarketId = {}
}: MarketsViewProps) {
  const router = useRouter();
  const [category, setCategory] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");
  const [sort, setSort] = useState<string>("closing-soon");
  const [openSortDropdown, setOpenSortDropdown] = useState<boolean>(false);
  const filterRowRef = useRef<HTMLDivElement>(null);
  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const safeMarkets = markets ?? [];
  const marketIds = useMemo(() => new Set(safeMarkets.map((m) => m.id)), [safeMarkets]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel("markets-predictions")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "predictions"
        },
        (payload) => {
          const marketId = (payload.new as { market_id?: string })?.market_id;
          if (marketId && marketIds.has(marketId)) {
            router.refresh();
          }
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [marketIds, router]);
  const categories = useMemo(() => {
    const set = new Set(safeMarkets.map((m) => m.category));
    return Array.from(set).sort();
  }, [safeMarkets]);

  const allTags = useMemo(() => {
    const map = new Map<string, number>();
    safeMarkets.forEach((m) => {
      (m.tags ?? []).forEach((t) => {
        map.set(t, (map.get(t) ?? 0) + 1);
      });
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([t]) => t);
  }, [safeMarkets]);

  // Close sort dropdown when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target as Node)) {
        setOpenSortDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = useMemo(() => {
    let list = [...safeMarkets];
    if (category !== "all") list = list.filter((m) => m.category === category);
    if (tag !== "all") list = list.filter((m) => (m.tags ?? []).includes(tag));
    const getClose = (m: Market) => (m.closes_at ? new Date(m.closes_at).getTime() : Number.MAX_SAFE_INTEGER);
    switch (sort) {
      case "closing-latest":
        list.sort((a, b) => getClose(b) - getClose(a));
        break;
      case "title-az":
        list.sort((a, b) => (a.title ?? "").localeCompare(b.title ?? ""));
        break;
      case "title-za":
        list.sort((a, b) => (b.title ?? "").localeCompare(a.title ?? ""));
        break;
      default:
        list.sort((a, b) => getClose(a) - getClose(b));
    }
    return list;
  }, [safeMarkets, category, tag, sort]);

  const categoryLabel = category === "all" ? "All" : CATEGORY_LABELS[category] ?? category;
  const tagLabel = tag === "all" ? "All" : formatTag(tag);
  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label ?? "Sort";

  const sortDropdownBase =
    "absolute right-0 top-full z-50 mt-1.5 min-w-[180px] origin-top-right rounded-xl border border-gray-200/80 bg-white/95 py-1 shadow-lg backdrop-blur-md transition-[opacity,transform] duration-200 ease-out dark:border-gray-600/80 dark:bg-gray-800/95 dark:backdrop-blur-md";
  const sortDropdownOpen = "opacity-100 scale-100";
  const sortDropdownClosed = "pointer-events-none opacity-0 scale-95";

  return (
    <div className="space-y-5">
      {/* Filter row: Modern chip-based horizontal scroll pattern */}
      <div
        ref={filterRowRef}
        className="flex flex-col gap-3 border-b border-gray-200 pb-4 dark:border-gray-700 sm:flex-row sm:items-center sm:gap-4"
      >
        {/* Active filters section - left side */}
        <div className="flex flex-wrap items-center gap-2 shrink-0" role="group" aria-label="Active filters">
          {category !== "all" && (
            <FilterChip
              label={categoryLabel}
              isActive={true}
              onClick={() => setCategory("all")}
              icon={<IconCategory className="h-3.5 w-3.5" />}
              ariaLabel={`Remove category filter: ${categoryLabel}`}
            />
          )}
          {tag !== "all" && (
            <FilterChip
              label={tagLabel}
              isActive={true}
              onClick={() => setTag("all")}
              icon={<IconTag className="h-3.5 w-3.5" />}
              ariaLabel={`Remove topic filter: ${tagLabel}`}
            />
          )}
          
          {/* Sort dropdown */}
          <div ref={sortDropdownRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setOpenSortDropdown(!openSortDropdown)}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 transition-all duration-200 hover:border-primary/50 hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-primary/40 dark:hover:bg-primary/5 dark:focus:ring-offset-gray-900"
              aria-expanded={openSortDropdown}
              aria-haspopup="listbox"
              aria-label="Sort markets"
            >
              <IconSort className="h-3.5 w-3.5 shrink-0 text-gray-500 dark:text-gray-400" aria-hidden />
              <span className="hidden sm:inline">{sortLabel}</span>
              <IconChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-gray-400 transition-transform duration-200 ${
                  openSortDropdown ? "rotate-180" : ""
                }`}
                aria-hidden
              />
            </button>
            <div
              className={`${sortDropdownBase} ${openSortDropdown ? sortDropdownOpen : sortDropdownClosed}`}
              role="listbox"
              aria-label="Sort options"
            >
              {SORT_OPTIONS.map((opt) => {
                const isActive = sort === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onClick={() => {
                      setSort(opt.value);
                      setOpenSortDropdown(false);
                    }}
                    className={`flex w-full items-center px-3 py-2 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-primary/10 font-medium text-primary dark:bg-primary/20 dark:text-primary"
                        : "text-gray-700 hover:bg-gray-50 dark:text-gray-200 dark:hover:bg-gray-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Inactive filters scroll section - right side */}
        <div className="relative flex-1 min-w-0 w-full sm:w-auto">
          {/* Fade gradient on left edge when scrolled */}
          <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-8 bg-gradient-to-r from-white to-transparent dark:from-gray-900 dark:to-transparent" />
          
          {/* Scrollable container */}
          <div
            ref={scrollContainerRef}
            className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Filter options"
          >
            {/* Category chips */}
            <div className="flex items-center gap-2 shrink-0" role="group" aria-label="Category filters">
              <span className="hidden text-xs font-medium text-gray-500 dark:text-gray-400 md:inline" aria-hidden="true">Categories:</span>
              <FilterChip
                label="All"
                isActive={category === "all"}
                onClick={() => setCategory("all")}
                icon={<IconCategory className="h-3.5 w-3.5" />}
                ariaLabel="Show all categories"
              />
              {categories.map((c) => (
                <FilterChip
                  key={c}
                  label={CATEGORY_LABELS[c] ?? c}
                  isActive={category === c}
                  onClick={() => setCategory(c)}
                  ariaLabel={`Filter by category: ${CATEGORY_LABELS[c] ?? c}`}
                />
              ))}
            </div>

            {/* Tag chips */}
            {allTags.length > 0 && (
              <div className="flex items-center gap-2 shrink-0 ml-2 pl-2 border-l border-gray-200 dark:border-gray-700" role="group" aria-label="Topic filters">
                <span className="hidden text-xs font-medium text-gray-500 dark:text-gray-400 md:inline" aria-hidden="true">Topics:</span>
                <FilterChip
                  label="All"
                  isActive={tag === "all"}
                  onClick={() => setTag("all")}
                  icon={<IconTag className="h-3.5 w-3.5" />}
                  ariaLabel="Show all topics"
                />
                {allTags.map((t) => (
                  <FilterChip
                    key={t}
                    label={formatTag(t)}
                    isActive={tag === t}
                    onClick={() => setTag(t)}
                    ariaLabel={`Filter by topic: ${formatTag(t)}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Fade gradient on right edge when scrollable */}
          <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-8 bg-gradient-to-l from-white to-transparent dark:from-gray-900 dark:to-transparent" />
        </div>

        {/* Results counter */}
        <div className="flex items-center gap-2 shrink-0 text-sm text-gray-700 dark:text-gray-200 sm:ml-auto">
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Results:</span>
          <span className="font-semibold tabular-nums">{filtered.length}</span>
        </div>
      </div>

      {/* Market grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((m) => (
          <MarketCard
            key={m.id}
            market={m}
            outcomes={outcomesByMarketId[m.id] ?? []}
            volumeByOutcome={volumeByMarketId[m.id]}
            userPrediction={userPredictionByMarketId[m.id]}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 py-10 text-center text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900/50 dark:text-gray-400">
          <p className="font-medium">No markets match this filter.</p>
          <p className="mt-1 text-xs">Try a different category or tag.</p>
        </div>
      )}
    </div>
  );
}

function MarketCard({
  market,
  outcomes,
  volumeByOutcome,
  userPrediction
}: {
  market: Market;
  outcomes: MarketOutcome[];
  volumeByOutcome?: VolumeByOutcome;
  userPrediction?: { outcomeLabel: string; status: string };
}) {
  const closes = market.closes_at ? new Date(market.closes_at) : null;
  const href = `/markets/${market.slug ?? market.id}`;
  const categoryLabel = CATEGORY_LABELS[market.category] ?? market.category;

  const winningOutcome = outcomes.find((o) => o.is_winning_outcome === true);
  const isSettled = market.status === "settled";

  const ratioPct =
    outcomes.length >= 2
      ? computeRatioPct(volumeByOutcome ?? null, outcomes)
      : null;

  return (
    <div className="group flex flex-col rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-200 hover:border-emerald-400 hover:shadow-lg hover:-translate-y-0.5 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-emerald-600">
      <div className="flex flex-1 flex-col p-5">
        <div className="flex gap-4">
          <div className="min-w-0 flex-1">
            <Link
              href={href}
              className="no-underline hover:no-underline [&>*]:no-underline [&>*]:hover:no-underline"
            >
              <h2 className="heading-subsection line-clamp-3 leading-snug text-gray-900 transition-colors group-hover:text-emerald-700 dark:text-gray-100 dark:group-hover:text-emerald-400">
                {market.title}
              </h2>
            </Link>
            <span className="mt-2.5 inline-block w-fit rounded-md bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
              {categoryLabel}
            </span>
          </div>
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100 shadow-sm transition-transform duration-200 group-hover:scale-105 dark:border-gray-600 dark:bg-gray-700">
            {market.image_url ? (
              <Image
                src={market.image_url}
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center text-2xl text-gray-400 dark:text-gray-500"
                aria-hidden
              >
                ?
              </div>
            )}
          </div>
        </div>

        {isSettled && winningOutcome && (
          <p className="mt-3 text-xs font-medium text-gray-600 dark:text-gray-300">
            Settled: <span className="text-emerald-600 dark:text-emerald-400">{winningOutcome.label}</span>
          </p>
        )}
        {userPrediction && (
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
            You: <span className="font-medium">{userPrediction.outcomeLabel}</span>
            {userPrediction.status !== "pending" && (
              <span
                className={
                  userPrediction.status === "won"
                    ? "ml-1 font-medium text-emerald-600 dark:text-emerald-400"
                    : userPrediction.status === "lost"
                      ? "ml-1 font-medium text-red-600 dark:text-red-400"
                      : ""
                }
              >
                · {userPrediction.status}
              </span>
            )}
          </p>
        )}

        <div className="mt-4">
          <MarketCardActions market={market} outcomes={outcomes} ratioPct={ratioPct} />
        </div>
        <div className="mt-3">
          <YesNoRatioBar ratioPct={ratioPct} />
        </div>
      </div>
      <div className="flex items-center justify-between rounded-b-xl border-t border-gray-100 bg-gray-50 px-5 py-3 dark:border-gray-700 dark:bg-gray-800/50">
        {closes ? (
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Closes{" "}
            {closes.toLocaleDateString("en-NG", {
              month: "short",
              day: "numeric"
            })}
          </span>
        ) : (
          <span />
        )}
        <Link
          href={href}
          className="text-xs font-semibold text-emerald-600 transition-colors hover:text-emerald-700 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          Make prediction →
        </Link>
      </div>
    </div>
  );
}
