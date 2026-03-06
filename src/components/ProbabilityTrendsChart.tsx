"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import {
  ResponsiveContainer,
  Area,
  AreaChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";
import { RefreshCw, Info } from "lucide-react";

interface HistoryPoint {
  t: number;
  p: number;
}

type TimeRange = "1h" | "6h" | "1d" | "1w" | "1m" | "3m" | "max";

const TIME_RANGES: { value: TimeRange; label: string; ms: number }[] = [
  { value: "1h", label: "1H", ms: 60 * 60 * 1000 },
  { value: "6h", label: "6H", ms: 6 * 60 * 60 * 1000 },
  { value: "1d", label: "1D", ms: 24 * 60 * 60 * 1000 },
  { value: "1w", label: "1W", ms: 7 * 24 * 60 * 60 * 1000 },
  { value: "1m", label: "1M", ms: 30 * 24 * 60 * 60 * 1000 },
  { value: "3m", label: "3M", ms: 90 * 24 * 60 * 60 * 1000 },
  { value: "max", label: "Max", ms: Infinity }
];

const MAX_POINTS = 80;

function filterAndSample(
  history: HistoryPoint[],
  rangeMs: number
): HistoryPoint[] {
  const now = Date.now();
  const cutoff = rangeMs === Infinity ? 0 : now - rangeMs;
  const filtered = history.filter((h) => h.t >= cutoff);
  if (filtered.length <= MAX_POINTS) return filtered;

  const step = Math.ceil(filtered.length / MAX_POINTS);
  return filtered.filter((_, i) => i % step === 0 || i === filtered.length - 1);
}

function formatTimeLabel(t: number, range: TimeRange): string {
  const d = new Date(t);
  switch (range) {
    case "1h":
    case "6h":
      return d.toLocaleTimeString("en-NG", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });
    case "1d":
      return d.toLocaleTimeString("en-NG", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });
    case "1w":
      return d.toLocaleDateString("en-NG", {
        weekday: "short",
        day: "numeric"
      });
    case "1m":
    case "3m":
    case "max":
      return d.toLocaleDateString("en-NG", {
        month: "short",
        day: "numeric"
      });
    default:
      return d.toLocaleString("en-NG");
  }
}

interface ProbabilityTrendsChartProps {
  marketId: string;
  isAdmin?: boolean;
}

export function ProbabilityTrendsChart({
  marketId,
  isAdmin = false
}: ProbabilityTrendsChartProps) {
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [dataSource, setDataSource] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState<TimeRange>("1d");

  const fetchData = async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    try {
      const res = await fetch(`/api/markets/${marketId}/probability-history`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data: { history: HistoryPoint[]; data_source?: string } =
        await res.json();
      setHistory(data.history ?? []);
      setDataSource(data.data_source || "predictions");
      setIsLive(true);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error loading chart"
      );
      setIsLive(false);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(!!entry?.isIntersecting),
      { rootMargin: "50px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchData();
    const POLL_INTERVAL_MS = 30000;
    const interval = setInterval(() => {
      if (!cancelled && inView) fetchData();
    }, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [marketId, inView]);

  const rangeMs = TIME_RANGES.find((r) => r.value === timeRange)?.ms ?? Infinity;
  const sampledHistory = useMemo(
    () => filterAndSample(history, rangeMs),
    [history, rangeMs]
  );

  const chartData = useMemo(
    () =>
      sampledHistory.map(({ t, p }) => ({
        time: t,
        timeLabel: formatTimeLabel(t, timeRange),
        yesProbability: p,
        noProbability: 100 - p
      })),
    [sampledHistory, timeRange]
  );

  const currentYes =
    chartData.length > 0
      ? chartData[chartData.length - 1].yesProbability
      : null;
  const currentNo =
    chartData.length > 0
      ? chartData[chartData.length - 1].noProbability
      : null;

  const getDataSourceLabel = (source: string): string => {
    const labels: Record<string, string> = {
      predictions: "Live",
      external: "External",
      sports: "Sports",
      finance: "Finance",
      demo: "Demo",
      mixed: "Mixed",
      "predictions+external": "Pred + Ext",
      "predictions+demo": "Pred + Demo",
      "external+demo": "Ext + Demo"
    };
    return labels[source] || source;
  };

  const getDataSourceColor = (source: string): string => {
    if (source.includes("predictions"))
      return "text-emerald-600 dark:text-emerald-400";
    if (
      source.includes("external") ||
      source.includes("sports") ||
      source.includes("finance")
    )
      return "text-blue-600 dark:text-blue-400";
    if (source.includes("demo"))
      return "text-amber-600 dark:text-amber-400";
    return "text-gray-600 dark:text-gray-400";
  };

  if (loading) {
    return (
      <div
        ref={containerRef}
        className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/40"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="h-4 w-24 animate-pulse rounded-lg bg-gray-200/80 dark:bg-gray-600/40" />
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div
                key={i}
                className="h-7 w-9 animate-pulse rounded-full bg-gray-200/80 dark:bg-gray-600/40"
                style={{ animationDelay: `${i * 40}ms` }}
              />
            ))}
          </div>
        </div>
        <div className="mb-3 flex gap-4">
          <div className="h-4 w-16 animate-pulse rounded bg-gray-200/60 dark:bg-gray-600/30" />
          <div className="h-4 w-14 animate-pulse rounded bg-gray-200/60 dark:bg-gray-600/30" />
        </div>
        <div className="relative h-[180px] overflow-hidden rounded-xl bg-gradient-to-br from-gray-50 to-gray-100/80 dark:from-gray-800/50 dark:to-gray-900/50">
          <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/10" />
          <div className="absolute bottom-0 left-0 right-0 h-px bg-gray-200/60 dark:bg-gray-600/40" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="overflow-hidden rounded-2xl border border-rose-200/80 bg-white p-5 shadow-sm dark:border-rose-800/40 dark:bg-gray-800/40">
        <h3 className="heading-subsection mb-2">Likelihood over time</h3>
        <div className="flex h-[160px] items-center justify-center rounded-xl bg-rose-50/50 text-sm text-rose-600 dark:bg-rose-900/20 dark:text-rose-400">
          {error}
        </div>
      </div>
    );
  }

  if (history.length < 2) {
    return (
      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/40">
        <h3 className="heading-subsection mb-2">Likelihood over time</h3>
        <div className="flex h-[160px] items-center justify-center rounded-xl bg-gray-50/80 text-sm text-gray-500 dark:bg-gray-900/50 dark:text-gray-400">
          No prediction history yet
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm dark:border-gray-700/60 dark:bg-gray-800/40"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="heading-subsection">Likelihood over time</h3>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1">
            {TIME_RANGES.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setTimeRange(r.value)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all duration-200 ${
                  timeRange === r.value
                    ? "bg-emerald-100 text-emerald-800 shadow-sm dark:bg-emerald-900/50 dark:text-emerald-200"
                    : "bg-gray-100/80 text-gray-600 hover:bg-gray-200/80 dark:bg-gray-700/50 dark:text-gray-400 dark:hover:bg-gray-600/50"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {isAdmin && (
            <div className="flex items-center gap-2">
              {dataSource && (
                <span
                  title={`Source: ${getDataSourceLabel(dataSource)}`}
                  className={`flex items-center gap-1 text-[10px] font-medium ${getDataSourceColor(dataSource)}`}
                >
                  <Info className="h-3 w-3" />
                  {getDataSourceLabel(dataSource)}
                </span>
              )}
              <button
                type="button"
                onClick={() => fetchData(true)}
                disabled={refreshing}
                className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-600/50 dark:hover:text-gray-300"
                title="Refresh"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
              </button>
              {isLive && (
                <span className="flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {currentYes !== null && (
        <div className="mb-3 flex gap-6 text-xs">
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-sm" />
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              YES {currentYes.toFixed(1)}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-sm" />
            <span className="font-semibold text-rose-700 dark:text-rose-400">
              NO {currentNo?.toFixed(1)}%
            </span>
          </div>
        </div>
      )}

      <div className="h-[180px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" debounce={200}>
          <AreaChart
            data={chartData}
            margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
          >
            <defs>
              <linearGradient
                id={`colorYes-${marketId}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="5%"
                  stopColor="rgb(34 197 94)"
                  stopOpacity={0.35}
                />
                <stop
                  offset="95%"
                  stopColor="rgb(34 197 94)"
                  stopOpacity={0}
                />
              </linearGradient>
              <linearGradient id={`colorNo-${marketId}`} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="rgb(244 63 94)"
                  stopOpacity={0.25}
                />
                <stop
                  offset="95%"
                  stopColor="rgb(244 63 94)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="currentColor"
              className="opacity-[0.08]"
              vertical={false}
            />
            <XAxis
              dataKey="time"
              tickFormatter={(t) => formatTimeLabel(t, timeRange)}
              tick={{ fontSize: 10 }}
              stroke="currentColor"
              className="text-gray-500 dark:text-gray-400"
              interval="preserveStartEnd"
              minTickGap={32}
            />
            <YAxis
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 10 }}
              width={32}
              stroke="currentColor"
              className="text-gray-500 dark:text-gray-400"
              ticks={[0, 25, 50, 75, 100]}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="rounded-xl border border-gray-200/80 bg-white/95 px-3 py-2.5 text-xs shadow-lg backdrop-blur dark:border-gray-600/60 dark:bg-gray-800/95">
                    <div className="mb-1.5 font-medium text-gray-700 dark:text-gray-300">
                      {d.timeLabel}
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                        YES: {d.yesProbability.toFixed(1)}%
                      </div>
                      <div className="font-semibold text-rose-600 dark:text-rose-400">
                        NO: {d.noProbability.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Area
              type="monotoneX"
              dataKey="yesProbability"
              stroke="rgb(34 197 94)"
              strokeWidth={2}
              fill={`url(#colorYes-${marketId})`}
              dot={false}
              activeDot={{ r: 4, fill: "rgb(34 197 94)" }}
              isAnimationActive={false}
            />
            <Area
              type="monotoneX"
              dataKey="noProbability"
              stroke="rgb(244 63 94)"
              strokeWidth={2}
              fill={`url(#colorNo-${marketId})`}
              dot={false}
              activeDot={{ r: 4, fill: "rgb(244 63 94)" }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
