export interface NewsArticle {
  id: string;
  title: string;
  url: string;
  source: string;
  published_at: string;
  snippet: string;
  image_url?: string;
  summary?: string; // AI-generated summary
  summary_provider?: string; // Which AI provider generated the summary
}

export interface NewsProvider {
  searchArticles(query: string, options?: { maxResults?: number }): Promise<NewsArticle[]>;
}

export interface NewsProviderOptions {
  maxResults?: number;
  allowedDomains?: string[];
  country?: string;
}
