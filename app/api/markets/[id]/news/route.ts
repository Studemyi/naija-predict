import { NextResponse } from "next/server";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import { getNewsProviderFromSettings, getNewsProvidersWithFallback } from "@/lib/news/getNewsProvider";
import { buildNewsQueryFromMarket } from "@/lib/news/queryBuilder";
import { getSiteSetting } from "@/lib/siteSettings";
import type { NewsIntegrationSettings } from "@/lib/news/getNewsProvider";
import { summarizeArticles } from "@/lib/news/summarization";
import type { NewsArticle } from "@/lib/news/providers";
import { filterByRelevance } from "@/lib/news/relevance";

export const dynamic = "force-dynamic";

/**
 * Fetches articles from a provider with error handling
 */
async function fetchFromProvider(
  provider: Awaited<ReturnType<typeof getNewsProviderFromSettings>>,
  query: string,
  maxResults: number
): Promise<NewsArticle[]> {
  if (!provider) {
    return [];
  }

  try {
    const articles = await provider.searchArticles(query, { maxResults });
    return articles.length > 0 ? articles : [];
  } catch (error) {
    console.error("Error fetching from provider:", error);
    return [];
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: marketId } = await params;

  if (!marketId) {
    return NextResponse.json({ error: "Market ID required" }, { status: 400 });
  }

  const supabase = getSupabaseServiceClientIfAvailable();
  if (!supabase) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }

  // Check if news is enabled
  const newsSettings = await getSiteSetting<NewsIntegrationSettings>("news_integration");
  if (newsSettings?.enabled === false) {
    return NextResponse.json({ articles: [] });
  }

  // Get TTL from settings (default 10 minutes - reduced from 15 for fresher content)
  const ttlMinutes = newsSettings?.ttl_minutes ?? 10;
  const ttlMs = ttlMinutes * 60 * 1000;
  
  // Stale-while-revalidate: serve stale cache if it's less than 30 minutes old
  const staleTtlMs = 30 * 60 * 1000;

  // Check cache
  const { data: cached } = await supabase
    .from("market_news_cache")
    .select("*")
    .eq("market_id", marketId)
    .order("fetched_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const now = Date.now();
  const cacheAge = cached?.fetched_at
    ? now - new Date(cached.fetched_at).getTime()
    : Infinity;

  // Check for force refresh query param
  const url = new URL(req.url);
  const forceRefresh = url.searchParams.get("force_refresh") === "true";

  // Stale-while-revalidate: return cached data immediately if available and not too old
  const isStale = cached && cacheAge < staleTtlMs && !cached.error;
  const isFresh = cached && cacheAge < ttlMs && !cached.error;

  if (!forceRefresh && isFresh) {
    // Return fresh cached data
    const articles = cached.articles as NewsArticle[];
    const response = NextResponse.json({
      articles: articles,
      cached: true,
      fetched_at: cached.fetched_at
    });
    response.headers.set("X-Cache-Status", "HIT");
    return response;
  }

  // If stale but valid, return it and refresh in background
  let shouldReturnStale = false;
  if (!forceRefresh && isStale && cached.articles && (cached.articles as NewsArticle[]).length > 0) {
    shouldReturnStale = true;
  }

  // Fetch fresh news
  const { data: market } = await supabase
    .from("markets")
    .select("*")
    .eq("id", marketId)
    .maybeSingle();

  if (!market) {
    return NextResponse.json({ error: "Market not found" }, { status: 404 });
  }

  const query = buildNewsQueryFromMarket(market as any);
  const maxResults = newsSettings?.max_articles_per_market ?? 5;

  // Try to fetch fresh articles
  let articles: NewsArticle[] = [];
  let fetchError: string | null = null;

  try {
    // Try hybrid approach: get providers with fallback
    const providers = await getNewsProvidersWithFallback();
    
    if (providers.length > 0) {
      // Try providers in order until we get results
      for (const provider of providers) {
        articles = await fetchFromProvider(provider, query, maxResults);
        if (articles.length > 0) {
          break; // Success, stop trying other providers
        }
      }
    } else {
      // Fallback to single provider
      const provider = await getNewsProviderFromSettings();
      articles = await fetchFromProvider(provider, query, maxResults);
    }

    // If no articles found and we have stale cache, use it
    if (articles.length === 0 && shouldReturnStale) {
      articles = cached.articles as NewsArticle[];
    }
  } catch (error) {
    fetchError = error instanceof Error ? error.message : "Unknown error";
    console.error("Error fetching news:", fetchError);
    
    // If we have stale cache, use it
    if (shouldReturnStale && cached.articles) {
      articles = cached.articles as NewsArticle[];
    }
  }

  // Apply relevance filtering to fresh articles
  if (articles.length > 0 && !shouldReturnStale) {
    const minRelevanceScore = newsSettings?.min_relevance_score ?? 0.15;
    const originalCount = articles.length;
    const originalArticles = [...articles]; // Store original before filtering
    articles = filterByRelevance(articles, market as any, minRelevanceScore);
    
    if (articles.length < originalCount && articles.length > 0) {
      console.log(
        `Filtered ${originalCount - articles.length} low-relevance articles ` +
        `(kept ${articles.length} above ${minRelevanceScore} threshold)`
      );
    } else if (articles.length === 0 && originalCount > 0) {
      // If all articles were filtered, lower threshold and try again
      console.warn(
        `All ${originalCount} articles filtered. Lowering threshold to 0.1 for this market.`
      );
      articles = filterByRelevance(originalArticles, market as any, 0.1);
    }
  }

  // Summarize articles if enabled
  if (articles.length > 0 && newsSettings?.summarization_enabled !== false) {
    try {
      const summarizationProvider = newsSettings?.summarization_provider;
      const summaries = await summarizeArticles(
        articles.map((a) => ({ title: a.title, snippet: a.snippet, url: a.url })),
        { provider: summarizationProvider }
      );

      // Add summaries to articles
      articles = articles.map((article, index) => ({
        ...article,
        summary: summaries[index]?.summary || article.snippet,
        summary_provider: summaries[index]?.provider
      }));
    } catch (summarizeError) {
      console.error("Error summarizing articles:", summarizeError);
      // Continue without summaries
    }
  }

  // Save to cache (only if we got fresh articles)
  if (articles.length > 0 && !shouldReturnStale) {
    try {
      await supabase.from("market_news_cache").insert({
        market_id: marketId,
        provider: newsSettings?.provider ?? "hybrid",
        articles: articles,
        error: null
      });
    } catch (cacheError) {
      console.error("Error saving to cache:", cacheError);
    }
  }

  // Return response
  if (shouldReturnStale && articles.length > 0) {
    const response = NextResponse.json({
      articles,
      cached: true,
      fetched_at: cached.fetched_at,
      stale: true
    });
    response.headers.set("X-Cache-Status", "STALE");
    return response;
  }

  if (articles.length === 0) {
    // Save error to cache if we have one
    if (fetchError) {
      try {
        await supabase.from("market_news_cache").insert({
          market_id: marketId,
          provider: newsSettings?.provider ?? "hybrid",
          articles: [],
          error: fetchError
        });
      } catch (cacheError) {
        console.error("Error saving error to cache:", cacheError);
      }
    }

    // Return cached error if available
    if (cached?.error) {
      return NextResponse.json({
        articles: [],
        error: cached.error,
        cached: true
      });
    }

    return NextResponse.json({
      articles: [],
      error: fetchError || "No articles found"
    });
  }

  const response = NextResponse.json({
    articles,
    cached: false,
    fetched_at: new Date().toISOString()
  });
  response.headers.set("X-Cache-Status", "MISS");
  return response;
}
