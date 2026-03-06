"use client";

import Image from "next/image";
import Link from "next/link";
import { YesNoRatioBar } from "@/components/YesNoRatioBar";
import type { TopMarket, TopMarketOutcome } from "@/lib/topPerformingMarkets";
import { useCallback, useEffect, useRef, useState } from "react";

const CATEGORY_LABELS: Record<string, string> = {
  politics: "Politics",
  finance: "Finance",
  entertainment: "Entertainment",
  other: "Other",
  sports: "Sports",
};

const AUTO_SCROLL_MS = 6000;
const REFETCH_MS = 45000;

const CARD_GAP = 12;

interface HotMarketsTickerProps {
  /** Server-rendered initial data to avoid loading flash */
  initialMarkets?: TopMarket[];
}

export function HotMarketsTicker({ initialMarkets = [] }: HotMarketsTickerProps) {
  const [markets, setMarkets] = useState<TopMarket[]>(initialMarkets);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [loaded, setLoaded] = useState(initialMarkets.length > 0);
  const [activeIndex, setActiveIndex] = useState(0);
  const autoScrollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const cardRefsRef = useRef<Map<number, HTMLDivElement | null>>(new Map());

  const fetchMarkets = useCallback(() => {
    return fetch("/api/markets/top-performing")
      .then((res) => {
        if (!res.ok) throw new Error(`API error: ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) setMarkets(data);
      })
      .catch(() => {});
  }, []);

  // Sync state when initialMarkets prop has data (handles SSR/hydration)
  useEffect(() => {
    if (initialMarkets.length > 0) {
      setMarkets(initialMarkets);
      setLoaded(true);
    }
  }, [initialMarkets]);

  useEffect(() => {
    setReducedMotion(
      typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    if (initialMarkets.length === 0) {
      fetchMarkets().finally(() => setLoaded(true));
    }
  }, [fetchMarkets, initialMarkets.length]);

  useEffect(() => {
    if (!loaded) return;
    const id = setInterval(fetchMarkets, REFETCH_MS);
    return () => clearInterval(id);
  }, [fetchMarkets, loaded]);

  const goTo = useCallback(
    (index: number) => {
      if (markets.length === 0) return;
      setActiveIndex((index + markets.length) % markets.length);
    },
    [markets.length]
  );

  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);
  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);

  // Auto-advance every 6s (skip when reduced motion)
  useEffect(() => {
    if (reducedMotion || markets.length <= 1) return;
    const id = setInterval(() => {
      setActiveIndex((i) => (i + 1) % markets.length);
    }, AUTO_SCROLL_MS);
    autoScrollRef.current = id;
    return () => clearInterval(id);
  }, [markets.length, reducedMotion]);

  // Scroll to active index (smooth scroll) - uses scrollIntoView so it works with responsive card widths
  useEffect(() => {
    if (reducedMotion || markets.length <= 1) return;
    const cardEl = cardRefsRef.current.get(activeIndex);
    cardEl?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [activeIndex, markets.length, reducedMotion]);

  if (!loaded) {
    return (
      <div className="flex min-h-[120px] items-center justify-center rounded-2xl bg-gray-50 py-4 text-xs text-gray-500 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-600">
        <span>Loading hot markets…</span>
      </div>
    );
  }

  if (markets.length === 0) {
    return (
      <Link
        href="/markets"
        className="no-underline hover:no-underline flex min-h-[120px] items-center justify-center rounded-2xl bg-gray-50 py-4 text-xs font-medium text-emerald-700 ring-1 ring-gray-200 transition-colors hover:ring-emerald-300 dark:bg-gray-800 dark:text-emerald-400 dark:ring-gray-600 dark:hover:ring-emerald-500"
      >
        View all markets →
      </Link>
    );
  }

  const items = (markets ?? []).map((m) => ({
    ...m,
    href: `/markets/${m.slug ?? m.id}`,
    categoryLabel: CATEGORY_LABELS[m.category] ?? m.category,
  }));

  // Single card: same responsive layout as carousel cards
  if (items.length === 1) {
    const m = items[0];
    return (
      <div className="w-full min-w-0 overflow-hidden rounded-2xl bg-gray-50 ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600">
        <div className="p-3">
          <MarketCard item={m} />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl bg-gray-50 ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-600">
      <div className="relative p-3">
        {/* Prev / Next controls */}
        <div className="absolute left-2 right-2 top-1/2 z-10 flex -translate-y-1/2 justify-between pointer-events-none">
          <button
            type="button"
            onClick={goPrev}
            className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-md ring-1 ring-gray-200 transition hover:bg-white hover:text-emerald-600 dark:bg-gray-800/90 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-800 dark:hover:text-emerald-400"
            aria-label="Previous market"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={goNext}
            className="pointer-events-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-md ring-1 ring-gray-200 transition hover:bg-white hover:text-emerald-600 dark:bg-gray-800/90 dark:text-gray-300 dark:ring-gray-600 dark:hover:bg-gray-800 dark:hover:text-emerald-400"
            aria-label="Next market"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Horizontal strip: responsive cards with scroll-snap */}
        <div
          ref={scrollContainerRef}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden scroll-smooth scrollbar-hide py-1"
          role="group"
          aria-label={`Market ${activeIndex + 1} of ${items.length}`}
        >
          {items.map((item, i) => (
            <div
              key={item.id}
              ref={(el) => {
                cardRefsRef.current.set(i, el);
              }}
              className="shrink-0 snap-center snap-always"
            >
              <MarketCard item={item} />
            </div>
          ))}
        </div>

        {/* Dots indicator */}
        <div className="mt-3 flex justify-center gap-1.5" role="tablist" aria-label="Market slides">
          {items.map((_, i) => (
            <button
              key={items[i].id}
              type="button"
              role="tab"
              aria-selected={i === activeIndex}
              aria-label={`Go to market ${i + 1}`}
              onClick={() => goTo(i)}
              className={`h-2 rounded-full transition-all duration-200 ${
                i === activeIndex
                  ? "w-5 bg-emerald-500 dark:bg-emerald-400"
                  : "w-2 bg-gray-300 hover:bg-gray-400 dark:bg-gray-600 dark:hover:bg-gray-500"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function MarketCard({
  item,
}: {
  item: { id: string; href: string; title: string; categoryLabel: string; image_url: string | null; outcomes: TopMarketOutcome[]; volume: number };
}) {
  return (
    <Link
      href={item.href}
      className="no-underline hover:no-underline flex w-[min(260px,max(200px,calc(100vw-5rem)))] shrink-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:border-emerald-300 hover:shadow-md dark:border-gray-600 dark:bg-gray-900 dark:hover:border-emerald-600"
    >
      <div className="relative h-24 w-full shrink-0 overflow-hidden bg-gray-100 dark:bg-gray-700">
        {item.image_url ? (
          <Image src={item.image_url} alt="" fill sizes="(max-width: 640px) 240px, 260px" className="object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl text-gray-400 dark:text-gray-500" aria-hidden>?</div>
        )}
      </div>
      <div className="flex flex-col p-3">
        <h3 className="heading-subsection line-clamp-2 leading-snug">{item.title}</h3>
        <span className="mt-1.5 inline-block w-fit rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">{item.categoryLabel}</span>
        {(item.outcomes ?? []).length >= 2 && (
          <YesNoRatioBar ratioPct={item.outcomes} className="mt-2" />
        )}
        {item.volume > 0 && (
          <p className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-500">Total market volume: ₦{(item.volume / 100).toLocaleString("en-NG", { maximumFractionDigits: 0 })}</p>
        )}
      </div>
    </Link>
  );
}
