import { NextResponse } from "next/server";
import { VERIFIED_NIGERIAN_SOURCES, getVerifiedSourcesByCategory } from "@/lib/news/verifiedSources";
import type { NewsArticle } from "@/lib/news/providers";

export const dynamic = "force-dynamic";

interface RssFeedItem {
  title: string;
  link: string;
  pubDate?: string;
  description?: string;
  content?: string;
  contentSnippet?: string;
}

/**
 * Fetches and parses a single RSS feed
 */
async function fetchRssFeed(feedUrl: string, sourceName: string, timeout = 5000): Promise<NewsArticle[]> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    const response = await fetch(feedUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "application/rss+xml, application/xml, text/xml, */*",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const xmlText = await response.text();
    const articles = parseRssXml(xmlText, sourceName);
    return articles;
  } catch (error) {
    // Silently handle errors - some feeds may be blocked or unavailable
    // Only log if it's not a common error (403, timeout, etc.)
    if (error instanceof Error && !error.message.includes("403") && !error.message.includes("Abort")) {
      console.warn(`Error fetching RSS feed from ${sourceName}:`, error.message);
    }
    return [];
  }
}

/**
 * Parses RSS XML using regex-based parsing (server-side compatible)
 * Supports RSS 2.0 and Atom formats
 */
function parseRssXml(xmlText: string, sourceName: string): NewsArticle[] {
  try {
    const articles: NewsArticle[] = [];

    // Extract all items/entries (RSS 2.0 uses <item>, Atom uses <entry>)
    const itemRegex = /<(?:item|entry)[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
    const items = xmlText.match(itemRegex) || [];

    items.forEach((itemXml, index) => {
      try {
        // Extract title
        const titleMatch = itemXml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const title = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : "";

        // Extract link (RSS uses <link>, Atom uses <link> with href attribute)
        let link = "";
        const linkMatch = itemXml.match(/<link[^>]*(?:href=["']([^"']+)["']|>([^<]+)<\/link>)/i);
        if (linkMatch) {
          link = linkMatch[1] || linkMatch[2] || "";
        }

        // Extract pubDate (RSS) or published/updated (Atom)
        const pubDateMatch =
          itemXml.match(/<(?:pubDate|published|updated)[^>]*>([\s\S]*?)<\/(?:pubDate|published|updated)>/i) ||
          itemXml.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i);
        const pubDate = pubDateMatch ? pubDateMatch[1].trim() : new Date().toISOString();

        // Extract description (RSS) or content/summary (Atom)
        const descMatch =
          itemXml.match(/<(?:description|content|summary)[^>]*>([\s\S]*?)<\/(?:description|content|summary)>/i) ||
          itemXml.match(/<content[^>]*type=["']html["'][^>]*>([\s\S]*?)<\/content>/i);
        let description = descMatch ? descMatch[1] : "";

        // Clean HTML tags and decode entities
        description = description
          .replace(/<[^>]*>/g, "")
          .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
          .trim();
        description = decodeHtmlEntities(description);

        const snippet = description.substring(0, 300) || title.substring(0, 200);

        if (title && link) {
          articles.push({
            id: `rss-${sourceName.toLowerCase().replace(/\s+/g, "-")}-${index}-${Date.now()}`,
            title,
            url: link,
            source: sourceName,
            published_at: pubDate,
            snippet: snippet,
          });
        }
      } catch (err) {
        console.error(`Error parsing RSS item ${index}:`, err);
      }
    });

    return articles;
  } catch (error) {
    console.error(`Error parsing RSS XML for ${sourceName}:`, error);
    return [];
  }
}

/**
 * Decodes HTML entities
 */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, "/")
    .replace(/&#x60;/g, "`")
    .replace(/&#x3D;/g, "=")
    .replace(/&apos;/g, "'")
    .trim();
}

/**
 * Filters articles by query keywords
 */
function filterArticlesByQuery(articles: NewsArticle[], query: string): NewsArticle[] {
  if (!query || query.trim().length === 0) {
    return articles;
  }

  const queryLower = query.toLowerCase();
  const keywords = queryLower.split(/\s+/).filter((k) => k.length > 2);

  return articles.filter((article) => {
    const titleLower = article.title.toLowerCase();
    const snippetLower = article.snippet.toLowerCase();
    const combined = `${titleLower} ${snippetLower}`;

    // Check if at least one keyword matches
    return keywords.some((keyword) => combined.includes(keyword));
  });
}

/**
 * GET /api/news/rss
 * Fetches news articles from RSS feeds of verified Nigerian sources
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = url.searchParams.get("q") || "";
    const category = url.searchParams.get("category") || undefined;
    const maxResults = parseInt(url.searchParams.get("maxResults") || "10", 10);

    // Get verified sources for the category
    const sources = getVerifiedSourcesByCategory(category);

    // RSS feed URLs mapping
    const rssFeedUrls: Record<string, string> = {
      "Punch": "https://punchng.com/feed/",
      "Vanguard": "https://www.vanguardngr.com/feed/",
      "Premium Times": "https://www.premiumtimesng.com/feed/",
      "Channels TV": "https://www.channelstv.com/feed/",
      "The Cable": "https://www.thecable.ng/feed/",
      "Guardian Nigeria": "https://guardian.ng/feed/",
      "BusinessDay": "https://businessday.ng/feed/",
      "The Nation": "https://thenationonlineng.net/feed/",
      "ThisDay": "https://www.thisdaylive.com/feed/",
      "Tribune Online": "https://tribuneonlineng.com/feed/",
      "Daily Trust": "https://dailytrust.com/feed/",
      "The Sun": "https://sunnewsonline.com/feed/",
    };

    // Limit to 10 sources to avoid timeout
    const sourcesToFetch = sources.slice(0, 10);

    // Fetch RSS feeds in parallel
    const fetchPromises = sourcesToFetch.map((source) => {
      const feedUrl = rssFeedUrls[source.name];
      if (!feedUrl) {
        return Promise.resolve([]);
      }
      return fetchRssFeed(feedUrl, source.name);
    });

    const results = await Promise.all(fetchPromises);
    let allArticles = results.flat();

    // Filter by query if provided
    if (query) {
      allArticles = filterArticlesByQuery(allArticles, query);
    }

    // Sort by date (newest first)
    allArticles.sort((a, b) => {
      const dateA = new Date(a.published_at).getTime();
      const dateB = new Date(b.published_at).getTime();
      return dateB - dateA;
    });

    // Remove duplicates (by URL)
    const seenUrls = new Set<string>();
    allArticles = allArticles.filter((article) => {
      if (seenUrls.has(article.url)) {
        return false;
      }
      seenUrls.add(article.url);
      return true;
    });

    // Limit results
    const limitedArticles = allArticles.slice(0, maxResults);

    return NextResponse.json({
      articles: limitedArticles,
      total: limitedArticles.length,
      sources: sourcesToFetch.map((s) => s.name),
    });
  } catch (error) {
    console.error("Error in RSS API route:", error);
    return NextResponse.json(
      {
        articles: [],
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
