"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface AdminTableScrollWrapperProps {
  children: React.ReactNode;
  className?: string;
}

function FullscreenOpenIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
    </svg>
  );
}

function FullscreenCloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

export function AdminTableScrollWrapper({ children, className = "" }: AdminTableScrollWrapperProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [contentWidth, setContentWidth] = useState(2000);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const showScrollAids = canScrollLeft || canScrollRight;
  /** Ignore the next scroll event from this element (we caused it by setting scrollLeft) to avoid sync loop */
  const ignoreScrollFrom = useRef<"main" | "top" | null>(null);
  const lastScrollState = useRef({ left: false, right: false, width: 0 });

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft < el.scrollWidth - el.clientWidth - 2;
    const width = el.scrollWidth;
    const last = lastScrollState.current;
    if (last.left !== left || last.right !== right || last.width !== width) {
      last.left = left;
      last.right = right;
      last.width = width;
      setCanScrollLeft(left);
      setCanScrollRight(right);
      setContentWidth(width);
    }
  }, []);

  const syncFromMain = useCallback(() => {
    if (ignoreScrollFrom.current === "main") {
      ignoreScrollFrom.current = null;
      return;
    }
    const main = scrollRef.current;
    const top = topScrollRef.current;
    if (main && top) {
      const left = main.scrollLeft;
      ignoreScrollFrom.current = "top";
      requestAnimationFrame(() => {
        if (topScrollRef.current) topScrollRef.current.scrollLeft = left;
      });
    }
  }, []);

  const syncFromTop = useCallback(() => {
    if (ignoreScrollFrom.current === "top") {
      ignoreScrollFrom.current = null;
      return;
    }
    const main = scrollRef.current;
    const top = topScrollRef.current;
    if (main && top) {
      const left = top.scrollLeft;
      ignoreScrollFrom.current = "main";
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.scrollLeft = left;
      });
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState);
    el.addEventListener("scroll", syncFromMain);
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      el.removeEventListener("scroll", syncFromMain);
      ro.disconnect();
    };
  }, [updateScrollState, syncFromMain]);

  useEffect(() => {
    const top = topScrollRef.current;
    const main = scrollRef.current;
    if (!top || !main) return;
    top.addEventListener("scroll", syncFromTop);
    const left = main.scrollLeft;
    ignoreScrollFrom.current = "top";
    requestAnimationFrame(() => {
      if (topScrollRef.current) topScrollRef.current.scrollLeft = left;
    });
    return () => top.removeEventListener("scroll", syncFromTop);
  }, [syncFromTop, showScrollAids]);

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(200, el.clientWidth * 0.35);
    el.scrollBy({ left: dir === "left" ? -step : step, behavior: "smooth" });
  };

  return (
    <div className={`relative ${className}`}>
      {/* Toolbar: fullscreen open */}
      <div className="flex justify-end pb-2">
        <button
          type="button"
          onClick={() => setFullscreenOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 shadow-sm transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700"
          aria-label="View table in full screen"
        >
          <FullscreenOpenIcon className="h-5 w-5" />
        </button>
      </div>

      {/* Top scroll track: visible when table overflows so users can scroll without reaching the bottom */}
      {showScrollAids && (
        <div
          ref={topScrollRef}
          className="admin-table-scroll-track overflow-x-auto overflow-y-hidden border-b border-gray-200 bg-gray-50/80 dark:border-gray-700 dark:bg-gray-800/50"
          aria-hidden
        >
          <div style={{ width: contentWidth, minHeight: 1 }} className="h-3" />
        </div>
      )}
      <div ref={scrollRef} className="overflow-x-auto">
        {children}
      </div>
      {showScrollAids && (
        <>
          <button
            type="button"
            onClick={() => scroll("left")}
            className="admin-table-scroll-btn admin-table-scroll-btn-left"
            aria-label="Scroll table left"
          >
            <span aria-hidden>←</span>
          </button>
          <button
            type="button"
            onClick={() => scroll("right")}
            className="admin-table-scroll-btn admin-table-scroll-btn-right"
            aria-label="Scroll table right"
          >
            <span aria-hidden>→</span>
          </button>
        </>
      )}

      {/* Fullscreen popup */}
      {fullscreenOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-gray-900/95 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Table full screen view"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-gray-700 bg-gray-800/90 px-4 py-2">
            <span className="text-sm font-medium text-gray-200">Table view</span>
            <button
              type="button"
              onClick={() => setFullscreenOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-700 hover:text-white"
              aria-label="Close full screen"
            >
              <FullscreenCloseIcon className="h-5 w-5" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-4">
            <div className="overflow-x-auto rounded-lg border border-gray-700 bg-white dark:bg-gray-900">
              {children}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
