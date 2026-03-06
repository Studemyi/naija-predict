"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { Market, MarketOutcome } from "@/types/db";
import type { RatioPct } from "@/lib/ratioPct";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import { YesNoRatioBar } from "@/components/YesNoRatioBar";
import { ChevronDown, Star } from "lucide-react";
import { MarketComments, type MarketComment } from "@/components/markets/MarketComments";
import { MarketNewsSection } from "@/components/markets/MarketNewsSection";
import { OutcomeCard } from "./OutcomeCard";

const ProbabilityTrendsChart = dynamic(
  () => import("@/components/ProbabilityTrendsChart").then((m) => ({ default: m.ProbabilityTrendsChart })),
  { ssr: false, loading: () => <ChartPlaceholder /> }
);

function ChartPlaceholder() {
  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-600 dark:bg-gray-800/50">
      <h3 className="heading-subsection mb-2 text-sm text-gray-800 dark:text-gray-200">
        Likelihood over time
      </h3>
      <div className="flex h-[200px] items-center justify-center text-sm text-gray-500 dark:text-gray-400">
        Loading…
      </div>
    </div>
  );
}

function LazyChartSection({
  marketId,
  isAdmin
}: {
  marketId: string;
  isAdmin: boolean;
}) {
  const [inView, setInView] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setInView(true);
      },
      { rootMargin: "100px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="mt-4">
      {inView ? (
        <ProbabilityTrendsChart marketId={marketId} isAdmin={isAdmin} />
      ) : (
        <ChartPlaceholder />
      )}
    </div>
  );
}
import { PredictionForm } from "./prediction-form";
import { TrackMarketView } from "./TrackMarketView";

type VolumeByOutcome = { label: string; volume: number }[];

interface MarketDetailClientProps {
  market: Market;
  outcomes: MarketOutcome[];
  volumeByOutcome: VolumeByOutcome | null;
  totalVolumeKobo: number;
  ratioPct: RatioPct | null;
  currentUserId: string | null;
  isAdmin: boolean;
  initialComments: MarketComment[];
}

function getVolumePctForOutcome(
  ratioPct: RatioPct | null,
  outcome: MarketOutcome
): number | null {
  if (!ratioPct) return null;
  const label = outcome.label.trim().toUpperCase();
  return ratioPct.find((r) => r.label === label)?.pct ?? null;
}

function getTotalStakeForOutcome(
  volumeByOutcome: VolumeByOutcome | null,
  outcome: MarketOutcome
): number {
  if (!volumeByOutcome) return 0;
  const label = outcome.label.trim().toUpperCase();
  return volumeByOutcome.find((v) => v.label === label)?.volume ?? 0;
}

export function MarketDetailClient({
  market,
  outcomes,
  volumeByOutcome,
  totalVolumeKobo,
  ratioPct,
  currentUserId,
  isAdmin,
  initialComments
}: MarketDetailClientProps) {
  const router = useRouter();
  const [selectedOutcomeId, setSelectedOutcomeId] = useState<string | null>(
    outcomes[0]?.id ?? null
  );

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let refreshTimeout: ReturnType<typeof setTimeout> | null = null;
    const channel = supabase
      .channel(`predictions:${market.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "predictions",
          filter: `market_id=eq.${market.id}`
        },
        () => {
          if (refreshTimeout) clearTimeout(refreshTimeout);
          refreshTimeout = setTimeout(() => {
            refreshTimeout = null;
            router.refresh();
          }, 500);
        }
      )
      .subscribe();
    return () => {
      if (refreshTimeout) clearTimeout(refreshTimeout);
      supabase.removeChannel(channel);
    };
  }, [market.id, router]);

  const closes = market.closes_at ? new Date(market.closes_at) : null;
  const isOpen = market.status === "open";
  const isSettled = market.status === "settled";
  const isClosed = market.status === "closed" || market.status === "voided";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr,380px]">
      <div className="space-y-6">
        <TrackMarketView marketId={market.id} />
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
              {market.category}
            </span>
            {market.tags && market.tags.length > 0 && (
              <span className="text-[11px] text-gray-500 dark:text-gray-400">
                {market.tags.map((t) => `#${t}`).join(" ")}
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold leading-tight text-gray-900 dark:text-gray-100 sm:text-2xl lg:text-3xl">
            {market.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            {closes && (
              <span>
                Closes{" "}
                {closes.toLocaleString("en-NG", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </span>
            )}
            {totalVolumeKobo > 0 && (
              <span className="font-semibold text-gray-700 dark:text-gray-300">
                Vol. ₦{(totalVolumeKobo / 100).toLocaleString("en-NG")}
              </span>
            )}
          </div>

          <div className="mt-6">
            <h2 className="heading-subsection mb-3">
              Outcomes and current prices
            </h2>
            <div className={`grid gap-3 ${outcomes.length <= 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
              {outcomes.map((o, idx) => (
                <OutcomeCard
                  key={o.id}
                  outcome={o}
                  outcomeIndex={idx}
                  volumePct={getVolumePctForOutcome(ratioPct, o)}
                  totalStakeKobo={getTotalStakeForOutcome(volumeByOutcome, o)}
                  isSelected={selectedOutcomeId === o.id}
                  onClick={() => setSelectedOutcomeId(o.id)}
                  disabled={!isOpen}
                />
              ))}
            </div>
            <YesNoRatioBar ratioPct={ratioPct} className="mt-3" />

            {/* Volume & News Section */}
            <div className="mt-6 space-y-4">
              {/* Enhanced Volume Display */}
              <div className="rounded-xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-emerald-50/30 p-5 shadow-sm dark:border-emerald-800/50 dark:from-emerald-900/20 dark:via-gray-800 dark:to-emerald-900/10">
                <h3 className="heading-subsection mb-4 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  Trading Volume
                </h3>
                
                {/* Total Volume - More Prominent */}
                {totalVolumeKobo > 0 && (
                  <div className="mb-4 rounded-lg border-2 border-emerald-300/50 bg-white/80 px-4 py-3 shadow-sm backdrop-blur-sm dark:border-emerald-700/50 dark:bg-gray-800/80">
                    <div className="flex items-baseline justify-between">
                      <div className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                        Total Volume
                      </div>
                      <div className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        ₦{(totalVolumeKobo / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Per-Outcome Volumes */}
                {volumeByOutcome && volumeByOutcome.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      By Outcome
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {volumeByOutcome.map((v) => (
                        <div
                          key={v.label}
                          className="flex items-center justify-between rounded-lg border border-gray-200 bg-white/60 px-3 py-2 backdrop-blur-sm dark:border-gray-700 dark:bg-gray-800/60"
                        >
                          <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                            {v.label}
                          </span>
                          <span className="text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                            ₦{(v.volume / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* News Section - search links first, articles loaded on expand */}
              <MarketNewsSection market={market} />
            </div>

            {outcomes.length >= 2 && (
              <LazyChartSection marketId={market.id} isAdmin={isAdmin} />
            )}
          </div>

          <details className="group mt-4 overflow-hidden rounded-lg border border-emerald-600/50 bg-gradient-to-r from-emerald-600 to-emerald-700 shadow-md dark:border-emerald-500/40 dark:from-emerald-700 dark:to-emerald-800">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-white transition-colors hover:from-emerald-500 hover:to-emerald-600 dark:hover:from-emerald-600 dark:hover:to-emerald-700 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 shrink-0 fill-amber-300 text-amber-300 animate-star-twinkle" aria-hidden />
                  <Star className="h-3.5 w-3.5 shrink-0 fill-amber-200/90 text-amber-200/90 animate-star-twinkle-delayed" aria-hidden />
                  <Star className="h-3 w-3 shrink-0 fill-amber-100/80 text-amber-100/80 animate-star-twinkle-delayed-2" aria-hidden />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold tracking-tight">Market description and rules</span>
                  <span className="text-[11px] font-medium text-emerald-100 dark:text-emerald-200">
                    Tap to reveal details →
                  </span>
                </span>
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-white/90 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <div className="mt-2 space-y-2 rounded-b-lg border-t border-emerald-600/30 bg-gray-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-gray-800/80">
              {market.resolution_source && (
                <p className="text-[13px] font-medium text-gray-700 dark:text-gray-300">
                  Settlement source: {market.resolution_source}
                </p>
              )}
              <p className="text-[13px] font-medium text-gray-600 dark:text-gray-400">
                Resolution source: Verified public data and official
                announcements (e.g. CBN, NBS, INEC, recognised international
                bodies, reputable news). Ambiguous outcomes may be voided or
                paused until a clear source is confirmed.
              </p>
              {market.description && (
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  {market.description}
                </p>
              )}
              <p className="text-[13px] text-gray-500 dark:text-gray-400">
                Market prices reflect participant sentiment and are not
                guarantees. Trade responsibly.
              </p>
            </div>
          </details>
        </section>

        <section className="lg:col-span-1">
          <MarketComments
            marketId={market.id}
            currentUserId={currentUserId}
            isAdmin={isAdmin}
            initialComments={initialComments}
          />
        </section>
      </div>

      <section className="lg:sticky lg:top-20 lg:z-40 lg:self-start lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:scrollbar-thin lg:scrollbar-thumb-gray-300 dark:lg:scrollbar-thumb-gray-700">
        {(isClosed || isSettled) ? (
          <div className="space-y-4 rounded-lg bg-white p-5 shadow dark:bg-gray-800">
            <h2 className="heading-subsection text-sm text-gray-900 dark:text-gray-100">
              {isSettled ? "Trading closed" : "Market closed"}
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isSettled
                ? "This market has been settled. No new predictions."
                : "Trading is closed for this market."}
            </p>
            {isSettled && outcomes.length > 0 && (
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                Winning outcome:{" "}
                {outcomes.find((o) => o.is_winning_outcome)?.label ?? "—"}
              </p>
            )}
          </div>
        ) : (
          <PredictionForm
            market={market}
            outcomes={outcomes}
            selectedOutcomeId={selectedOutcomeId}
            onSelectOutcome={setSelectedOutcomeId}
          />
        )}
      </section>
    </div>
  );
}
