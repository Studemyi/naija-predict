import type { NewsArticle, NewsProvider, NewsProviderOptions } from "./providers";

/**
 * RSS Feed Provider
 * Fetches news articles from RSS feeds of verified Nigerian news sources
 * Uses the /api/news/rss endpoint for server-side fetching and parsing
 */
export class RssFeedProvider implements NewsProvider {
  private options: NewsProviderOptions;

  constructor(options: NewsProviderOptions = {}) {
    this.options = {
      maxResults: 5,
      country: "ng",
      ...options,
    };
  }

  async searchArticles(query: string, options?: { maxResults?: number }): Promise<NewsArticle[]> {
    const maxResults = options?.maxResults ?? this.options.maxResults ?? 5;

    try {
      // Determine base URL for API call
      // In server-side context, use absolute URL if available, otherwise relative
      const baseUrl =
        process.env.NEXT_PUBLIC_SITE_URL ||
        (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
      
      // Build API URL
      const apiUrl = new URL("/api/news/rss", baseUrl);
      apiUrl.searchParams.set("q", query);
      apiUrl.searchParams.set("maxResults", String(maxResults));

      // Add category if available in options
      if (this.options.country) {
        // Category could be derived from query context, but for now we'll fetch general news
      }

      const response = await fetch(apiUrl.toString(), {
        headers: {
          "Content-Type": "application/json",
        },
        // In server-side context, we can't use next: { revalidate }
        // Cache is handled by the API route itself
      });

      if (!response.ok) {
        throw new Error(`RSS API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.error) {
        console.error("RSS API error:", data.error);
        return [];
      }

      return data.articles || [];
    } catch (error) {
      console.error("Error fetching news from RSS feeds:", error);
      return [];
    }
  }
}
