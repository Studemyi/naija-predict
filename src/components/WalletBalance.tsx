"use client";

import { useCallback, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";

export function WalletBalance() {
  const [balance, setBalance] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBalance = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    setError(null);
    const { data, error: rpcError } = await supabase.rpc("get_or_create_wallet");
    if (rpcError) {
      console.error("Wallet load error:", rpcError);
      // Fallback: try direct read in case wallet was created by trigger but RPC hit a race
      const { data: walletData } = await supabase
        .from("wallets")
        .select("balance")
        .maybeSingle();
      if (walletData != null) {
        setBalance(walletData.balance ?? 0);
        return;
      }
      setError(`Unable to load wallet balance. ${rpcError.message}`);
      setBalance(0);
      return;
    }
    setBalance(data?.balance ?? 0);
  }, []);

  useEffect(() => {
    loadBalance();
  }, [loadBalance]);

  if (balance === null) {
    return <div className="text-sm text-gray-500">Loading wallet...</div>;
  }

  return (
    <div className="rounded-lg bg-primary/10 px-4 py-3 dark:bg-primary/15">
      {error ? (
        <div className="flex flex-col gap-1">
          <span className="text-red-600 dark:text-red-400">{error}</span>
          <button
            type="button"
            onClick={loadBalance}
            className="text-xs font-medium text-primary underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-gray-600 dark:text-gray-400">Balance</span>
          <span className="text-xl font-bold tabular-nums text-primary md:text-2xl">
            {(balance / 100).toLocaleString("en-NG", {
              style: "currency",
              currency: "NGN"
            })}
          </span>
        </div>
      )}
    </div>
  );
}

