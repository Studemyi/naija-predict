"use client";

import { useState, useEffect } from "react";
import type { NewsArticle } from "@/lib/news/providers";
import { ChevronDown, ChevronUp, Search, ExternalLink, RefreshCw, CheckCircle2 } from "lucide-react";
import { generateGoogleSearchUrl, generateVerifiedSourcesSearchUrl } from "@/lib/news/verifiedSources";
import { buildNewsQueryFromMarket } from "@/lib/news/queryBuilder";
import { VERIFIED_NIGERIAN_SOURCES } from "@/lib/news/verifiedSources";
import type { Market } from "@/types/db";

interface MarketNewsSectionProps {
  market: Market;
}

export function MarketNewsSection({ market }: MarketNewsSectionProps) {
  const searchQuery = buildNewsQueryFromMarket(market);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [hasFetched, setHasFetched] = useState(false);
  const [showAllArticles, setShowAllArticles] = useState(false);

  const fetchArticles = async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else if (hasFetched) {
      return;
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const newsRes = await fetch(`/api/markets/${market.id}/news`);
      if (!newsRes.ok) throw new Error("Failed to fetch news");
      const newsData = await newsRes.json();
      if (newsData.articles?.length) {
        setArticles(newsData.articles);
        if (newsData.fetched_at) {
          setLastUpdated(newsData.fetched_at);
        }
      } else if (newsData.error) {
        setError(newsData.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
      setRefreshing(false);
      setHasFetched(true);
    }
  };

  // Auto-load articles on mount
  useEffect(() => {
    fetchArticles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market.id]); // Only re-fetch if market ID changes

  const handleRefresh = () => {
    fetchArticles(true);
  };

  const googleSearchUrl = searchQuery ? generateGoogleSearchUrl(searchQuery) : "#";
  const verifiedSourcesUrl = searchQuery ? generateVerifiedSourcesSearchUrl(searchQuery) : "#";

  // Get verified source info for badges
  const getSourceInfo = (sourceName: string) => {
    return VERIFIED_NIGERIAN_SOURCES.find(
      (s) => s.name.toLowerCase() === sourceName.toLowerCase() || sourceName.toLowerCase().includes(s.name.toLowerCase())
    );
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800/60">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="heading-subsection">
          What&apos;s on the news?
        </h3>
        <div className="flex items-center gap-2">
          {searchQuery && (
            <>
              <a
                href={verifiedSourcesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-[10px] font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                title="Search verified Nigerian news sources"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Verified Sources</span>
              </a>
              <a
                href={googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-[10px] font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                title="Search Google for this topic"
              >
                <Search className="h-3 w-3" />
                <span>Google</span>
              </a>
            </>
          )}
          {hasFetched && (
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-[10px] font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              title="Refresh news"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse space-y-2">
              <div className="h-3 w-3/4 rounded bg-gray-300 dark:bg-gray-700" />
              <div className="h-2 w-1/2 rounded bg-gray-200 dark:bg-gray-800" />
            </div>
          ))}
        </div>
      ) : error && articles.length === 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            News highlights aren&apos;t available right now. Use the search links above.
          </p>
          {searchQuery && (
            <div className="flex flex-wrap gap-2">
              <a
                href={verifiedSourcesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                Search verified sources →
              </a>
              <a
                href={googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                Search Google →
              </a>
            </div>
          )}
        </div>
      ) : articles.length === 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            No recent articles found. Try the search links above or check back soon.
          </p>
          {searchQuery && (
            <div className="flex flex-wrap gap-2">
              <a
                href={verifiedSourcesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                Search verified sources →
              </a>
              <a
                href={googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[10px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
              >
                Search Google →
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {refreshing && (
            <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-2 py-1 text-[10px] text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
              <RefreshCw className="h-3 w-3 animate-spin" />
              <span>Refreshing...</span>
            </div>
          )}
          {lastUpdated && !refreshing && (
            <div className="flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
              <CheckCircle2 className="h-3 w-3" />
              <span>Updated {formatRelativeTime(lastUpdated)}</span>
            </div>
          )}
          
          {/* Show first article */}
          {articles.length > 0 && (
            <ArticleCard key={articles[0].id} article={articles[0]} getSourceInfo={getSourceInfo} />
          )}
          
          {/* Show remaining articles if expanded */}
          {showAllArticles && articles.length > 1 && (
            <div className="space-y-3">
              {articles.slice(1, 5).map((article) => (
                <ArticleCard key={article.id} article={article} getSourceInfo={getSourceInfo} />
              ))}
            </div>
          )}
          
          {/* Learn more button */}
          {articles.length > 1 && !showAllArticles && (
            <button
              onClick={() => setShowAllArticles(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 dark:hover:bg-emerald-900/30"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Learn more ({articles.length - 1} more {articles.length === 2 ? "article" : "articles"})</span>
            </button>
          )}
          
          {/* Show less button */}
          {showAllArticles && articles.length > 1 && (
            <button
              onClick={() => setShowAllArticles(false)}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-[11px] font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show less</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ArticleCard({ 
  article, 
  getSourceInfo 
}: { 
  article: NewsArticle; 
  getSourceInfo: (sourceName: string) => { name: string; domain: string; category: string } | undefined;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasSummary = article.summary && article.summary !== article.snippet;
  const displayText = expanded && hasSummary ? article.summary : article.snippet;
  const sourceInfo = getSourceInfo(article.source);
  const isVerified = !!sourceInfo;

  return (
    <div className="rounded border border-gray-200 bg-white p-3 transition hover:border-emerald-300 hover:shadow-sm dark:border-gray-600 dark:bg-gray-900/40 dark:hover:border-emerald-600">
      <div className="mb-1 flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {article.source}
          </span>
          {isVerified && (
            <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1 py-0.5 text-[8px] font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
              <CheckCircle2 className="h-2.5 w-2.5" />
              Verified
            </span>
          )}
        </div>
        <span className="text-[10px] text-gray-400 dark:text-gray-500">
          {formatRelativeTime(article.published_at)}
        </span>
      </div>
      <h4 className="mb-1 line-clamp-2 text-xs font-semibold leading-snug text-gray-900 dark:text-gray-100">
        {article.title}
      </h4>
      {displayText && (
        <div className="mb-2">
          <p className={`text-[11px] leading-relaxed text-gray-600 dark:text-gray-400 ${expanded ? "" : "line-clamp-2"}`}>
            {displayText}
          </p>
          {hasSummary && (
            <button
              onClick={(e) => {
                e.preventDefault();
                setExpanded(!expanded);
              }}
              className="mt-1 flex items-center gap-1 text-[10px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-3 w-3" />
                  <span>Show less</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" />
                  <span>Show AI summary</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
      <a
        href={article.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-[10px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
        onClick={(e) => e.stopPropagation()}
      >
        <span>Read full article</span>
        <svg
          className="h-3 w-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
          />
        </svg>
      </a>
    </div>
  );
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    return `${diffDays}d ago`;
  }
  if (diffHours > 0) {
    return `${diffHours}h ago`;
  }
  const diffMins = Math.floor(diffMs / (1000 * 60));
  return diffMins > 0 ? `${diffMins}m ago` : "just now";
}
