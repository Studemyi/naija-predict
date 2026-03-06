import { getSiteSetting } from "@/lib/siteSettings";
import { ThirdPartyNewsApiProvider } from "./thirdPartyApiProvider";
import { CustomScraperProvider } from "./customScraperProvider";
import { RssFeedProvider } from "./rssFeedProvider";
import type { NewsProvider, NewsProviderOptions } from "./providers";

export interface NewsIntegrationSettings {
  enabled?: boolean;
  provider?: "third_party_api" | "custom_scraper" | "rss_feed" | "hybrid";
  allowed_domains?: string[];
  max_articles_per_market?: number;
  ttl_minutes?: number;
  summarization_enabled?: boolean;
  summarization_provider?: "openai" | "anthropic";
  min_relevance_score?: number; // Minimum relevance score (0-1) for filtering articles (default: 0.15)
}

/**
 * Gets the configured news provider based on site settings.
 * Implements hybrid fallback: API → RSS → Scraper
 */
export async function getNewsProviderFromSettings(): Promise<NewsProvider | null> {
  const settings = await getSiteSetting<NewsIntegrationSettings>("news_integration");

  if (settings?.enabled === false) {
    return null;
  }

  const provider = settings?.provider ?? "hybrid";

  // Explicit provider selection
  if (provider === "custom_scraper") {
    return new CustomScraperProvider();
  }

  if (provider === "rss_feed") {
    const options: NewsProviderOptions = {
      maxResults: settings?.max_articles_per_market ?? 5,
      allowedDomains: settings?.allowed_domains,
      country: "ng"
    };
    return new RssFeedProvider(options);
  }

  if (provider === "third_party_api") {
    const apiKey = process.env.NEWS_API_KEY;
    if (!apiKey) {
      console.warn("NEWS_API_KEY not configured. Falling back to RSS provider.");
      // Fallback to RSS
      const options: NewsProviderOptions = {
        maxResults: settings?.max_articles_per_market ?? 5,
        allowedDomains: settings?.allowed_domains,
        country: "ng"
      };
      return new RssFeedProvider(options);
    }

    const baseUrl = process.env.NEWS_API_BASE_URL || "https://newsapi.org/v2/top-headlines";
    const options: NewsProviderOptions = {
      maxResults: settings?.max_articles_per_market ?? 5,
      allowedDomains: settings?.allowed_domains,
      country: "ng"
    };
    return new ThirdPartyNewsApiProvider(apiKey, baseUrl, options);
  }

  // Hybrid mode: Try API first, fallback to RSS, then scraper
  if (provider === "hybrid" || !provider) {
    const apiKey = process.env.NEWS_API_KEY;
    
    if (apiKey) {
      // Try API provider first
      const baseUrl = process.env.NEWS_API_BASE_URL || "https://newsapi.org/v2/top-headlines";
      const options: NewsProviderOptions = {
        maxResults: settings?.max_articles_per_market ?? 5,
        allowedDomains: settings?.allowed_domains,
        country: "ng"
      };
      return new ThirdPartyNewsApiProvider(apiKey, baseUrl, options);
    }

    // Fallback to RSS (always available, no API key needed)
    const options: NewsProviderOptions = {
      maxResults: settings?.max_articles_per_market ?? 5,
      allowedDomains: settings?.allowed_domains,
      country: "ng"
    };
    return new RssFeedProvider(options);
  }

  // Default fallback to RSS
  const options: NewsProviderOptions = {
    maxResults: settings?.max_articles_per_market ?? 5,
    allowedDomains: settings?.allowed_domains,
    country: "ng"
  };
  return new RssFeedProvider(options);
}

/**
 * Gets multiple providers in fallback order for hybrid fetching
 * Used when we want to try multiple sources and return the first successful result
 */
export async function getNewsProvidersWithFallback(): Promise<NewsProvider[]> {
  const settings = await getSiteSetting<NewsIntegrationSettings>("news_integration");
  
  if (settings?.enabled === false) {
    return [];
  }

  const providers: NewsProvider[] = [];
  const options: NewsProviderOptions = {
    maxResults: settings?.max_articles_per_market ?? 5,
    allowedDomains: settings?.allowed_domains,
    country: "ng"
  };

  // Priority 1: Third-party API (if configured)
  const apiKey = process.env.NEWS_API_KEY;
  if (apiKey) {
    const baseUrl = process.env.NEWS_API_BASE_URL || "https://newsapi.org/v2/top-headlines";
    providers.push(new ThirdPartyNewsApiProvider(apiKey, baseUrl, options));
  }

  // Priority 2: RSS Feed Provider (always available)
  providers.push(new RssFeedProvider(options));

  // Priority 3: Custom Scraper (as last resort)
  providers.push(new CustomScraperProvider());

  return providers;
}
