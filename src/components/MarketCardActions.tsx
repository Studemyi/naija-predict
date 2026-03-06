"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import type { RatioPct } from "@/lib/ratioPct";
import type { Market, MarketOutcome } from "@/types/db";

interface MarketCardActionsProps {
  market: Market;
  outcomes: MarketOutcome[];
  ratioPct?: RatioPct | null;
}

/** Button styles for 2–5 outcomes. For Yes/No use emerald/rose; else use palette. */
const BUTTON_STYLES = [
  "border-emerald-500 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-200 dark:hover:bg-emerald-900/50 focus:ring-emerald-500",
  "border-rose-500 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-600 dark:bg-rose-900/30 dark:text-rose-200 dark:hover:bg-rose-900/50 focus:ring-rose-500",
  "border-indigo-500 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 dark:border-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-200 dark:hover:bg-indigo-900/50 focus:ring-indigo-500",
  "border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-900/50 focus:ring-amber-500",
  "border-teal-500 bg-teal-50 text-teal-800 hover:bg-teal-100 dark:border-teal-600 dark:bg-teal-900/30 dark:text-teal-200 dark:hover:bg-teal-900/50 focus:ring-teal-500"
];

function getPctForOutcome(ratioPct: RatioPct | null | undefined, label: string): number | null {
  if (!ratioPct) return null;
  const u = label.trim().toUpperCase();
  return ratioPct.find((x) => x.label.toUpperCase() === u)?.pct ?? null;
}

export function MarketCardActions({ market, outcomes, ratioPct }: MarketCardActionsProps) {
  const router = useRouter();
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [loadingOutcomeId, setLoadingOutcomeId] = useState<string | null>(null);
  const [message, setMessage] = useState<"placed" | "error" | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    let cancelled = false;

    const updateAuth = (session: { user: { id: string } } | null) => {
      if (!cancelled) {
        setUser(session?.user ? { id: session.user.id } : null);
      }
    };

    supabase.auth.getSession()
      .then(({ data: { session } }) => updateAuth(session))
      .catch(() => updateAuth(null));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      updateAuth(session);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const isOpen = market.status === "open";
  if (!isOpen || outcomes.length < 2) return null;

  const handlePredict = async (outcomeId: string) => {
    if (!user) {
      router.push("/login");
      return;
    }
    setLoadingOutcomeId(outcomeId);
    setMessage(null);
    setErrorText(null);

    const res = await fetch("/api/predictions/place", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        market_id: market.id,
        outcome_id: outcomeId,
        stake_amount: market.min_stake
      })
    });
    const data = await res.json().catch(() => ({}));

    setLoadingOutcomeId(null);
    if (!res.ok) {
      setMessage("error");
      setErrorText(data.error ?? "Failed to place prediction.");
    } else {
      setMessage("placed");
      router.refresh();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {outcomes.map((o, i) => {
          const pct = getPctForOutcome(ratioPct, o.label);
          const label =
            loadingOutcomeId === o.id
              ? "..."
              : pct != null
                ? `${o.label} ${pct}%`
                : o.label;
          const styleIdx = i % BUTTON_STYLES.length;
          const btnClass = BUTTON_STYLES[styleIdx];

          return (
            <button
              key={o.id}
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handlePredict(o.id);
              }}
              disabled={!!loadingOutcomeId}
              aria-label={`Place prediction on ${label}`}
              aria-busy={loadingOutcomeId === o.id}
              className={`flex-1 min-w-0 min-h-[44px] rounded-lg border-2 py-2 text-xs font-bold shadow-sm transition-all duration-200 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${btnClass}`}
            >
              {label}
            </button>
          );
        })}
      </div>
      {message === "placed" && (
        <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
          Prediction placed.
        </p>
      )}
      {message === "error" && errorText && (
        <p className="text-[10px] font-medium text-red-600 dark:text-red-400">
          {errorText}
        </p>
      )}
    </div>
  );
}
