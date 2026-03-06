"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import type { Market, MarketOutcome } from "@/types/db";
import { CreateMarketForm } from "../CreateMarketForm";
import { EditMarketModal, type PredictionRow } from "./EditMarketModal";
import { SettleMarketButton } from "./SettleMarketButton";

interface MarketsCardGridProps {
  markets: Market[];
  outcomesByMarket: Record<string, MarketOutcome[]>;
  predictionCountByMarket: Record<string, number>;
  predictionsByMarket: Record<string, PredictionRow[]>;
}

export function MarketsCardGrid({
  markets,
  outcomesByMarket,
  predictionCountByMarket,
  predictionsByMarket
}: MarketsCardGridProps) {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const [editingMarket, setEditingMarket] = useState<Market | null>(null);

  useEffect(() => {
    if (editId && markets.length > 0) {
      const m = markets.find((x) => x.id === editId);
      if (m) setEditingMarket(m);
    }
  }, [editId, markets]);

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <CreateMarketForm />
      </section>

      <section>
        <h2 className="heading-subsection mb-3">Markets</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {markets.map((market) => {
            const outcomes = outcomesByMarket[market.id] ?? [];
            const predictionCount = predictionCountByMarket[market.id] ?? 0;
            const closes = market.closes_at ? new Date(market.closes_at) : null;

            return (
              <div
                key={market.id}
                className="card flex flex-col overflow-hidden rounded-xl shadow-sm"
              >
                <div className="relative aspect-[16/10] w-full bg-gray-100 dark:bg-gray-700">
                  {market.image_url ? (
                    <Image
                      src={market.image_url}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[11px] text-gray-400 dark:text-gray-500">
                      No image
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {market.category}
                  </div>
                  <h3 className="heading-subsection mt-0.5 line-clamp-2 text-base">
                    {market.title}
                  </h3>
                  {market.tags && market.tags.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {market.tags.slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600 dark:bg-gray-700 dark:text-gray-400"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 capitalize dark:bg-gray-700 dark:text-gray-300">
                      {market.status}
                    </span>
                    {closes && (
                      <span>
                        Closes{" "}
                        {closes.toLocaleDateString("en-NG", {
                          month: "short",
                          day: "numeric"
                        })}
                      </span>
                    )}
                    <span>{outcomes.length} outcomes</span>
                    <span>{predictionCount} predictions</span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingMarket(market)}
                      className="rounded-lg border border-primary bg-white px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5 dark:bg-gray-800 dark:hover:bg-primary/10"
                    >
                      Edit
                    </button>
                    {market.status !== "settled" && market.status !== "voided" && (
                      <SettleMarketButton
                        marketId={market.id}
                        winningOutcomeId={null}
                        label="Void market"
                        variant="secondary"
                        disabled={false}
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {markets.length === 0 && (
          <p className="card rounded-lg p-6 text-center text-sm text-gray-500 dark:text-gray-400">
            No markets yet. Create one above.
          </p>
        )}
      </section>

      {editingMarket && (
        <EditMarketModal
          market={editingMarket}
          outcomes={outcomesByMarket[editingMarket.id] ?? []}
          predictionRows={predictionsByMarket[editingMarket.id] ?? []}
          onClose={() => setEditingMarket(null)}
        />
      )}
    </div>
  );
}
