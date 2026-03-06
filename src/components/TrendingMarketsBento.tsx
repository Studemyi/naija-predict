"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import type { TrendingMarket } from "@/lib/trendingMarkets";

const CATEGORY_LABELS: Record<string, string> = {
  politics: "Politics",
  finance: "Finance",
  entertainment: "Entertainment",
  other: "Other",
  sports: "Sports"
};

// Color schemes for gradient backgrounds with full class names
const GRADIENT_COLORS = [
  {
    bg: "bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-900/20 dark:to-emerald-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-emerald-300 dark:hover:border-emerald-600",
    badge: "bg-emerald-600 text-white dark:bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400"
  },
  {
    bg: "bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-blue-300 dark:hover:border-blue-600",
    badge: "bg-blue-600 text-white dark:bg-blue-500",
    text: "text-blue-600 dark:text-blue-400"
  },
  {
    bg: "bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-900/20 dark:to-purple-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-purple-300 dark:hover:border-purple-600",
    badge: "bg-purple-600 text-white dark:bg-purple-500",
    text: "text-purple-600 dark:text-purple-400"
  },
  {
    bg: "bg-gradient-to-br from-pink-50 to-pink-100/50 dark:from-pink-900/20 dark:to-pink-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-pink-300 dark:hover:border-pink-600",
    badge: "bg-pink-600 text-white dark:bg-pink-500",
    text: "text-pink-600 dark:text-pink-400"
  },
  {
    bg: "bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-900/20 dark:to-amber-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-amber-300 dark:hover:border-amber-600",
    badge: "bg-amber-600 text-white dark:bg-amber-500",
    text: "text-amber-600 dark:text-amber-400"
  },
  {
    bg: "bg-gradient-to-br from-cyan-50 to-cyan-100/50 dark:from-cyan-900/20 dark:to-cyan-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-cyan-300 dark:hover:border-cyan-600",
    badge: "bg-cyan-600 text-white dark:bg-cyan-500",
    text: "text-cyan-600 dark:text-cyan-400"
  },
  {
    bg: "bg-gradient-to-br from-indigo-50 to-indigo-100/50 dark:from-indigo-900/20 dark:to-indigo-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-indigo-300 dark:hover:border-indigo-600",
    badge: "bg-indigo-600 text-white dark:bg-indigo-500",
    text: "text-indigo-600 dark:text-indigo-400"
  },
  {
    bg: "bg-gradient-to-br from-rose-50 to-rose-100/50 dark:from-rose-900/20 dark:to-rose-800/10",
    border: "border-gray-200 dark:border-gray-700",
    hoverBorder: "hover:border-rose-300 dark:hover:border-rose-600",
    badge: "bg-rose-600 text-white dark:bg-rose-500",
    text: "text-rose-600 dark:text-rose-400"
  },
];

function getGradientColor(index: number) {
  return GRADIENT_COLORS[index % GRADIENT_COLORS.length];
}

function getMarketFooterLabel(market: TrendingMarket): string {
  if (market.source === "volume" && (market.total_volume ?? 0) > 0) {
    return `₦${((market.total_volume ?? 0) / 100).toLocaleString("en-NG")} vol`;
  }
  if (market.source === "volume") {
    return "By volume";
  }
  if (market.view_count > 0) {
    return `${market.view_count} views`;
  }
  return "Recent";
}

// Get topic-specific emoji based on category and market ID for consistency
function getTopicEmoji(category: string, marketId: string): string {
  const emojiMap: Record<string, string[]> = {
    politics: ["🗳️", "🏛️", "📊", "🎯", "⚖️", "👔"],
    finance: ["💰", "📈", "💵", "💎", "🏦", "💹"],
    entertainment: ["🎬", "🎵", "🎭", "🎪", "🎨", "📺"],
    sports: ["⚽", "🏀", "🏈", "🎾", "🏃", "🏆"],
    other: ["🔥", "⭐", "💡", "🎯", "✨", "🌟"]
  };
  
  const emojis = emojiMap[category.toLowerCase()] || emojiMap.other;
  // Use market ID to consistently pick an emoji for this market
  const index = marketId.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return emojis[index % emojis.length];
}

interface TrendingMarketsBentoProps {
  initialMarkets?: TrendingMarket[];
}

export function TrendingMarketsBento({ initialMarkets = [] }: TrendingMarketsBentoProps) {
  const [markets, setMarkets] = useState<TrendingMarket[]>(initialMarkets);
  const [loading, setLoading] = useState(false);
  const hasInitialized = useRef(false);

  const fetchTrending = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/trending-markets");
      if (res.ok) {
        const data = await res.json();
        const fetchedMarkets = data.markets ?? [];
        if (fetchedMarkets.length > 0) {
          setMarkets(fetchedMarkets);
        }
      }
    } catch (error) {
      console.error("Failed to fetch trending markets:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initialize with initialMarkets if provided and not already initialized
    if (!hasInitialized.current && initialMarkets.length > 0) {
      setMarkets(initialMarkets);
      hasInitialized.current = true;
    } else if (!hasInitialized.current && markets.length === 0) {
      // Only fetch if we don't have any markets yet
      fetchTrending();
      hasInitialized.current = true;
    }

    // Poll every 30 seconds for updates
    const interval = setInterval(fetchTrending, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update markets when initialMarkets prop changes (e.g., on navigation)
  useEffect(() => {
    if (initialMarkets.length > 0) {
      setMarkets(initialMarkets);
    }
  }, [initialMarkets]);

  // Don't render if we have no markets and we're not loading (and we didn't get initialMarkets)
  if (markets.length === 0 && !loading && initialMarkets.length === 0) {
    return null;
  }

  const featured = markets[0];
  const others = markets.slice(1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="heading-section">Trending markets</h2>
        {loading && (
          <span className="text-xs text-gray-500 dark:text-gray-400">Updating...</span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Featured large card */}
        {featured && (
          <Link
            href={`/markets/${featured.slug ?? featured.id}`}
            className="group relative col-span-1 overflow-hidden rounded-xl border border-gray-200 bg-gradient-to-br from-emerald-50 to-emerald-100/50 p-6 shadow-sm transition hover:border-emerald-300 hover:shadow-md dark:border-gray-700 dark:from-emerald-900/20 dark:to-emerald-800/10 dark:hover:border-emerald-600 [text-decoration:none!important] [&>*]:[text-decoration:none!important] [&_*]:[text-decoration:none!important] hover:[&_*]:[text-decoration:none!important]"
          >
            <div className="flex h-full flex-col justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white dark:bg-emerald-500 [text-decoration:none!important] hover:[text-decoration:none!important]">
                    {CATEGORY_LABELS[featured.category] ?? featured.category}
                  </span>
                  <span className="text-[10px] [text-decoration:none!important] hover:[text-decoration:none!important]">
                    {getTopicEmoji(featured.category, featured.id)}
                  </span>
                </div>
                <h3 className="heading-subsection mb-2 leading-tight [text-decoration:none!important]">
                  <span className="group-hover:[text-decoration:underline!important] [text-decoration:none!important]">{featured.title}</span>
                </h3>
                {featured.closes_at && (
                  <p className="text-xs text-gray-600 dark:text-gray-400 [text-decoration:none!important] hover:[text-decoration:none!important]">
                    Closes {formatTimeToClose(featured.closes_at)}
                  </p>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300 [text-decoration:none!important] hover:[text-decoration:none!important]">
                  {getMarketFooterLabel(featured)}
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 [text-decoration:none!important] hover:[text-decoration:none!important]">
                  View →
                </span>
              </div>
            </div>
            {featured.image_url && (
              <div className="pointer-events-none absolute right-0 top-0 h-full w-24 opacity-10">
                <Image
                  src={featured.image_url}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
            )}
          </Link>
        )}

        {/* Smaller cards */}
        {others.map((market, index) => {
          const colorScheme = getGradientColor(index);
          return (
            <Link
              key={market.id}
              href={`/markets/${market.slug ?? market.id}`}
              className={`group relative col-span-1 overflow-hidden rounded-xl border ${colorScheme.border} ${colorScheme.bg} p-6 shadow-sm transition ${colorScheme.hoverBorder} hover:shadow-md [text-decoration:none!important] [&>*]:[text-decoration:none!important] [&_*]:[text-decoration:none!important] hover:[&_*]:[text-decoration:none!important]`}
            >
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <span className={`rounded ${colorScheme.badge} px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide [text-decoration:none!important] hover:[text-decoration:none!important]`}>
                      {CATEGORY_LABELS[market.category] ?? market.category}
                    </span>
                    <span className="text-[10px] [text-decoration:none!important] hover:[text-decoration:none!important]">
                      {getTopicEmoji(market.category, market.id)}
                    </span>
                  </div>
                  <h3 className="heading-subsection mb-2 leading-tight [text-decoration:none!important]">
                    <span className="group-hover:[text-decoration:underline!important] [text-decoration:none!important]">{market.title}</span>
                  </h3>
                  {market.closes_at && (
                    <p className="text-xs text-gray-600 dark:text-gray-400 [text-decoration:none!important] hover:[text-decoration:none!important]">
                      Closes {formatTimeToClose(market.closes_at)}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 [text-decoration:none!important] hover:[text-decoration:none!important]">
                    {getMarketFooterLabel(market)}
                  </span>
                  <span className={`text-xs font-semibold ${colorScheme.text} [text-decoration:none!important] hover:[text-decoration:none!important]`}>
                    View →
                  </span>
                </div>
              </div>
              {market.image_url && (
                <div className="pointer-events-none absolute right-0 top-0 h-full w-24 opacity-10">
                  <Image
                    src={market.image_url}
                    alt=""
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function formatTimeToClose(closesAt: string): string {
  const close = new Date(closesAt);
  const now = new Date();
  const diffMs = close.getTime() - now.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffMs < 0) {
    return "Closed";
  }
  if (diffDays > 0) {
    return `in ${diffDays}d`;
  }
  if (diffHours > 0) {
    return `in ${diffHours}h`;
  }
  const diffMins = Math.floor(diffMs / (1000 * 60));
  return diffMins > 0 ? `in ${diffMins}m` : "soon";
}
