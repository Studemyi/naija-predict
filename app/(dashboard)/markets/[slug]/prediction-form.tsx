"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Market, MarketOutcome } from "@/types/db";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";

const QUICK_AMOUNTS_NGN = [1000, 5000, 10000, 50000];

interface Props {
  market: Market;
  outcomes: MarketOutcome[];
  /** When provided with onSelectOutcome, selection is controlled by parent (e.g. outcome cards). */
  selectedOutcomeId?: string | null;
  onSelectOutcome?: (outcomeId: string) => void;
}

export function PredictionForm({
  market,
  outcomes,
  selectedOutcomeId: controlledSelectedOutcomeId,
  onSelectOutcome
}: Props) {
  const supabase = createSupabaseBrowserClient();
  const router = useRouter();
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [balanceKobo, setBalanceKobo] = useState<number | null>(null);
  const [internalSelectedOutcomeId, setInternalSelectedOutcomeId] = useState<
    string | null
  >(outcomes[0]?.id ?? null);

  const selectedOutcomeId =
    controlledSelectedOutcomeId !== undefined
      ? controlledSelectedOutcomeId
      : internalSelectedOutcomeId;
  const setSelectedOutcomeId = (id: string) => {
    if (onSelectOutcome) onSelectOutcome(id);
    else setInternalSelectedOutcomeId(id);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user: u } }) => {
      setUser(u ? { id: u.id } : null);
      setAuthChecked(true);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount; supabase client is stable
  }, []);

  useEffect(() => {
    if (!user) return;
    const supabaseClient = createSupabaseBrowserClient();
    supabaseClient.rpc("get_or_create_wallet").then(({ data }) => {
      setBalanceKobo(data?.balance ?? 0);
    });
  }, [user]);
  // Stake is entered and displayed in Naira; we convert to kobo only when talking to the wallet.
  const [stake, setStake] = useState<number>(() => market.min_stake / 100);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedOutcome = outcomes.find((o) => o.id === selectedOutcomeId);
  const odds = selectedOutcome ? parseFloat(selectedOutcome.odds) : 0;
  // potentialPayout is computed in Naira for display
  const potentialPayout = Math.floor(stake * odds);
  const stakeKobo = Math.round(stake * 100);
  const insufficientBalance =
    balanceKobo !== null && stakeKobo > balanceKobo && stakeKobo > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOutcomeId || !user) return;
    if (balanceKobo !== null && stakeKobo > balanceKobo) {
      setError("Insufficient balance. Fund your account to continue.");
      return;
    }

    setLoading(true);
    setMessage(null);
    setError(null);

    const res = await fetch("/api/predictions/place", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        market_id: market.id,
        outcome_id: selectedOutcomeId,
        stake_amount: stakeKobo
      })
    });
    const data = await res.json().catch(() => ({}));

    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to place prediction.");
    } else {
      setMessage("Prediction placed successfully.");
      if (balanceKobo !== null) setBalanceKobo(balanceKobo - stakeKobo);
      router.refresh();
    }
  };

  if (authChecked && !user) {
    return (
      <div className="space-y-4 rounded-lg bg-white p-5 shadow">
        <h2 className="heading-subsection">Place your prediction</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          You must be signed in to place a prediction.
        </p>
        <Link
          href="/login"
          className="btn btn-primary inline-flex min-h-[44px] items-center justify-center rounded-full px-4 py-2 text-sm font-semibold"
        >
          Sign in to predict
        </Link>
      </div>
    );
  }

  if (!authChecked) {
    return (
      <div className="space-y-4 rounded-lg bg-white p-5 shadow">
        <h2 className="heading-subsection">Place your prediction</h2>
        <p className="text-sm text-gray-500">Loading…</p>
      </div>
    );
  }

  const maxStakeNgn = balanceKobo !== null ? balanceKobo / 100 : 0;
  const maxStakeCapped =
    market.max_stake != null
      ? Math.min(maxStakeNgn, market.max_stake / 100)
      : maxStakeNgn;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-lg bg-white p-5 shadow dark:bg-gray-800"
    >
      <h2 className="heading-subsection">Place your prediction</h2>

      {balanceKobo !== null && (
        <div className="rounded-lg border-2 border-primary/30 bg-primary/10 px-4 py-3 shadow-sm dark:border-primary/40 dark:bg-primary/15">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg" aria-hidden>💳</span>
              <span className="text-xs font-semibold uppercase tracking-wide text-primary/80 dark:text-primary/90">
                Available balance
              </span>
            </div>
            <span className="text-xl font-bold tabular-nums text-primary dark:text-primary md:text-2xl">
              {(balanceKobo / 100).toLocaleString("en-NG", {
                style: "currency",
                currency: "NGN"
              })}
            </span>
          </div>
        </div>
      )}

      {!onSelectOutcome && (
        <div className="space-y-2">
          <label htmlFor="outcome-select" className="block text-xs font-medium text-gray-700 dark:text-gray-300">
            Choose outcome
          </label>
          <select
            id="outcome-select"
            value={selectedOutcomeId ?? ""}
            onChange={(e) => setSelectedOutcomeId(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          >
            {outcomes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label} (odds {o.odds})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="stake-input" className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          Stake amount (NGN)
        </label>
        <input
          id="stake-input"
          type="number"
          min={market.min_stake / 100}
          max={market.max_stake != null ? market.max_stake / 100 : undefined}
          value={stake}
          onChange={(e) => setStake(Number(e.target.value))}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
        />
        <div className="flex flex-wrap gap-2">
          {QUICK_AMOUNTS_NGN.filter((a) => a >= market.min_stake / 100).map(
            (amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => setStake(amount)}
                className="rounded-md border border-gray-300 bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
              >
                ₦{amount.toLocaleString("en-NG")}
              </button>
            )
          )}
          {maxStakeCapped >= market.min_stake / 100 && (
            <button
              type="button"
              onClick={() => setStake(Math.floor(maxStakeCapped))}
              className="rounded-md border border-primary bg-primary/10 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/20 dark:border-primary/50 dark:bg-primary/20 dark:hover:bg-primary/30"
            >
              Max
            </button>
          )}
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Min: ₦{(market.min_stake / 100).toLocaleString("en-NG")}
          {market.max_stake != null &&
            `. Max: ₦${(market.max_stake / 100).toLocaleString("en-NG")}`}
          {" · "}
          Staking ₦{stake.toLocaleString("en-NG")}.
        </p>
      </div>

      <div className="rounded-lg border-2 border-emerald-200 bg-emerald-50 px-4 py-3 shadow-sm transition-all duration-200 dark:border-emerald-800 dark:bg-emerald-900/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg transition-transform duration-200">💰</span>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Potential payout
            </span>
          </div>
          <span className="text-xl font-bold text-emerald-700 transition-all duration-200 dark:text-emerald-300">
            ₦{potentialPayout.toLocaleString("en-NG")}
          </span>
        </div>
      </div>

      {insufficientBalance && (
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Insufficient balance.{" "}
          <Link
            href="/wallet?deposit=1"
            className="font-semibold underline hover:no-underline"
          >
            Fund your account
          </Link>{" "}
          to continue.
        </p>
      )}

      <button
        type="submit"
        disabled={loading || insufficientBalance}
        aria-busy={loading}
        aria-label={loading ? "Placing prediction" : "Place prediction"}
        className="btn btn-primary w-full min-h-[44px] rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50"
      >
        {loading ? "Placing prediction..." : "Place prediction"}
      </button>

      <p className="text-[11px] text-gray-500 dark:text-gray-400">
        By predicting, you agree to the{" "}
        <Link
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:no-underline"
        >
          Terms of Use
        </Link>
        .
      </p>

      {message && (
        <p className="text-xs text-green-700 dark:text-green-400">{message}</p>
      )}
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </form>
  );
}

