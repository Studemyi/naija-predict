import type { NewsArticle, NewsProvider, NewsProviderOptions } from "./providers";

/**
 * Third-party news API provider (e.g., NewsAPI, GNews).
 * This implementation uses a generic structure that can be adapted to different APIs.
 */
export class ThirdPartyNewsApiProvider implements NewsProvider {
  private apiKey: string;
  private baseUrl: string;
  private options: NewsProviderOptions;

  constructor(apiKey: string, baseUrl: string, options: NewsProviderOptions = {}) {
    this.apiKey = apiKey;
    this.baseUrl = baseUrl;
    this.options = {
      maxResults: 5,
      allowedDomains: [
        "punchng.com",
        "vanguardngr.com",
        "thenationonlineng.net",
        "premiumtimesng.com",
        "channelstv.com",
        "thecable.ng",
        "guardian.ng",
        "thisdaylive.com",
        "businessday.ng",
        "tribuneonlineng.com"
      ],
      country: "ng",
      ...options
    };
  }

  async searchArticles(query: string, options?: { maxResults?: number }): Promise<NewsArticle[]> {
    const maxResults = options?.maxResults ?? this.options.maxResults ?? 5;

    try {
      // Example implementation for NewsAPI.org format
      // Adjust URL and params based on your chosen provider
      const params = new URLSearchParams({
        q: query,
        apiKey: this.apiKey,
        pageSize: String(maxResults),
        language: "en"
      });

      if (this.options.country) {
        params.append("country", this.options.country);
      }

      const url = `${this.baseUrl}?${params.toString()}`;
      const response = await fetch(url, {
        headers: {
          "User-Agent": "NaijaPredict/1.0"
        }
      });

      if (!response.ok) {
        throw new Error(`News API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // Parse response based on provider format
      // This is a generic parser - adjust based on your provider's response structure
      const articles = this.parseResponse(data);

      // Filter by allowed domains if specified
      if (this.options.allowedDomains && this.options.allowedDomains.length > 0) {
        return articles.filter((article) => {
          try {
            const urlObj = new URL(article.url);
            return this.options.allowedDomains!.some(
              (domain) => urlObj.hostname === domain || urlObj.hostname.endsWith(`.${domain}`)
            );
          } catch {
            return false;
          }
        });
      }

      return articles.slice(0, maxResults);
    } catch (error) {
      console.error("Error fetching news from third-party API:", error);
      return [];
    }
  }

  private parseResponse(data: unknown): NewsArticle[] {
    // Generic parser - adjust based on your provider's response format
    // Example for NewsAPI.org format:
    if (typeof data === "object" && data !== null && "articles" in data) {
      const articles = (data as { articles: unknown[] }).articles;
      return articles
        .filter((a): a is Record<string, unknown> => typeof a === "object" && a !== null)
        .map((article, idx) => {
          // Handle source which can be an object with name property or a string
          let sourceName = "Unknown";
          if (article.source) {
            if (typeof article.source === "object" && article.source !== null && "name" in article.source) {
              sourceName = String((article.source as { name?: unknown }).name ?? "Unknown");
            } else if (typeof article.source === "string") {
              sourceName = article.source;
            }
          }

          return {
            id: `news-${idx}-${Date.now()}`,
            title: String(article.title ?? ""),
            url: String(article.url ?? ""),
            source: sourceName,
            published_at: String(article.publishedAt ?? article.published_at ?? new Date().toISOString()),
            snippet: String(article.description ?? article.content ?? "").substring(0, 200),
            image_url: typeof article.urlToImage === "string" ? article.urlToImage : undefined
          };
        })
        .filter((a) => a.title && a.url);
    }

    // Fallback: try to parse as array
    if (Array.isArray(data)) {
      return data
        .filter((a): a is Record<string, unknown> => typeof a === "object" && a !== null)
        .map((article, idx) => {
          // Handle source which can be an object with name property or a string
          let sourceName = "Unknown";
          if (article.source) {
            if (typeof article.source === "object" && article.source !== null && "name" in article.source) {
              sourceName = String((article.source as { name?: unknown }).name ?? "Unknown");
            } else if (typeof article.source === "string") {
              sourceName = article.source;
            }
          }

          return {
            id: `news-${idx}-${Date.now()}`,
            title: String(article.title ?? ""),
            url: String(article.url ?? ""),
            source: sourceName,
            published_at: String(article.published_at ?? article.publishedAt ?? new Date().toISOString()),
            snippet: String(article.snippet ?? article.description ?? "").substring(0, 200),
            image_url: typeof article.image_url === "string" ? article.image_url : undefined
          };
        })
        .filter((a) => a.title && a.url);
    }

    return [];
  }
}
