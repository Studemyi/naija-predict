"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { TrendingMarket } from "@/lib/trendingMarkets";

export function TrendingMarketsAdminView() {
  const [markets, setMarkets] = useState<TrendingMarket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrending = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/trending-markets");
        if (res.ok) {
          const data = await res.json();
          setMarkets(data.markets ?? []);
        }
      } catch (error) {
        console.error("Failed to fetch trending markets:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTrending();
  }, []);

  if (loading) {
    return <p className="text-xs text-gray-500 dark:text-gray-400">Loading...</p>;
  }

  if (markets.length === 0) {
    return (
      <p className="text-xs text-gray-500 dark:text-gray-400">
        No trending markets found. Markets need at least 3 views in the last 24 hours to appear here.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="mb-3 text-[11px] text-gray-500 dark:text-gray-400">
        Top markets by views in the last 24 hours. This matches what users see in the trending bento.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[11px]">
          <thead className="border-b text-gray-500 dark:border-gray-700 dark:text-gray-400">
            <tr>
              <th className="py-2 px-2">Rank</th>
              <th className="py-2 px-2">Market</th>
              <th className="py-2 px-2">Category</th>
              <th className="py-2 px-2 text-right">Views (24h)</th>
              <th className="py-2 px-2 text-right">Total Volume</th>
              <th className="py-2 px-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {markets.map((market, idx) => (
              <tr key={market.id} className="border-b last:border-0 dark:border-gray-700">
                <td className="py-2 px-2 font-medium text-gray-700 dark:text-gray-300">
                  #{idx + 1}
                </td>
                <td className="py-2 px-2">
                  <Link
                    href={`/markets/${market.slug ?? market.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {market.title}
                  </Link>
                </td>
                <td className="py-2 px-2 text-gray-600 dark:text-gray-400">
                  {market.category}
                </td>
                <td className="py-2 px-2 text-right font-medium text-gray-700 dark:text-gray-300">
                  {market.view_count}
                </td>
                <td className="py-2 px-2 text-right text-gray-600 dark:text-gray-400">
                  {market.total_volume
                    ? `₦${(market.total_volume / 100).toLocaleString("en-NG")}`
                    : "—"}
                </td>
                <td className="py-2 px-2">
                  <Link
                    href={`/markets/${market.slug ?? market.id}`}
                    className="text-xs text-primary hover:underline"
                  >
                    View →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
