import type { NewsArticle } from "./providers";
import type { Market } from "@/types/db";

/**
 * Calculates a relevance score for a news article relative to a market.
 * Returns a score between 0 and 1, where 1 is highly relevant.
 * 
 * Scoring factors:
 * - Keyword matches in title and snippet (weighted)
 * - Category matching
 * - Title word overlap
 */
export function calculateRelevanceScore(
  article: NewsArticle,
  market: Market
): number {
  const articleText = `${article.title} ${article.snippet} ${article.summary || ""}`.toLowerCase();
  const marketTitle = market.title.toLowerCase();
  const marketCategory = (market.category || "").toLowerCase();
  
  // Extract keywords from market title (words longer than 2 characters)
  const marketKeywords = marketTitle
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .filter((w) => !["the", "and", "for", "will", "this", "that"].includes(w));
  
  // Extract tags if available
  const marketTags = (market.tags || [])
    .map((t) => t.toLowerCase())
    .filter((t) => t.length > 2);
  
  let score = 0;
  let maxPossibleScore = 0;
  
  // 1. Title keyword matching (40% weight)
  const titleWeight = 0.4;
  maxPossibleScore += titleWeight;
  let titleMatches = 0;
  for (const keyword of marketKeywords.slice(0, 5)) { // Top 5 keywords
    if (article.title.toLowerCase().includes(keyword)) {
      titleMatches++;
    }
  }
  if (marketKeywords.length > 0) {
    score += (titleMatches / Math.min(marketKeywords.length, 5)) * titleWeight;
  }
  
  // 2. Snippet/keyword matching (30% weight)
  const snippetWeight = 0.3;
  maxPossibleScore += snippetWeight;
  let snippetMatches = 0;
  for (const keyword of marketKeywords.slice(0, 5)) {
    if (article.snippet.toLowerCase().includes(keyword)) {
      snippetMatches++;
    }
  }
  if (marketKeywords.length > 0) {
    score += (snippetMatches / Math.min(marketKeywords.length, 5)) * snippetWeight;
  }
  
  // 3. Tag matching (20% weight)
  const tagWeight = 0.2;
  if (marketTags.length > 0) {
    maxPossibleScore += tagWeight;
    let tagMatches = 0;
    for (const tag of marketTags) {
      if (articleText.includes(tag)) {
        tagMatches++;
      }
    }
    score += (tagMatches / marketTags.length) * tagWeight;
  }
  
  // 4. Category matching (10% weight)
  const categoryWeight = 0.1;
  maxPossibleScore += categoryWeight;
  if (marketCategory) {
    const categoryKeywords: Record<string, string[]> = {
      sports: ["sport", "football", "match", "game", "player", "team", "league", "championship"],
      politics: ["politic", "government", "election", "president", "minister", "party", "vote"],
      finance: ["economy", "financial", "naira", "currency", "bank", "market", "trade", "investment"],
      entertainment: ["entertainment", "movie", "music", "celebrity", "award", "show"],
    };
    
    const keywords = categoryKeywords[marketCategory] || [];
    let categoryMatches = 0;
    for (const keyword of keywords) {
      if (articleText.includes(keyword)) {
        categoryMatches++;
        break; // One match is enough for category
      }
    }
    if (keywords.length > 0) {
      score += (categoryMatches > 0 ? 1 : 0) * categoryWeight;
    }
  }
  
  // Normalize score to 0-1 range
  if (maxPossibleScore > 0) {
    score = Math.min(score / maxPossibleScore, 1);
  }
  
  // If no keywords found, give a base score for Nigeria-related content
  if (marketKeywords.length === 0 && articleText.includes("nigeria")) {
    score = Math.max(score, 0.2);
  }
  
  // Boost score if article mentions Nigeria (since all markets are Nigeria-related)
  if (articleText.includes("nigeria") || articleText.includes("nigerian")) {
    score = Math.min(score + 0.1, 1);
  }
  
  return score;
}

/**
 * Filters articles by relevance score and sorts by score (highest first).
 * Only returns articles above the minimum relevance threshold.
 */
export function filterByRelevance(
  articles: NewsArticle[],
  market: Market,
  minScore: number = 0.15
): NewsArticle[] {
  // Calculate scores for all articles
  const articlesWithScores = articles.map((article) => ({
    article,
    score: calculateRelevanceScore(article, market),
  }));
  
  // Filter by minimum score and sort by score (highest first)
  return articlesWithScores
    .filter(({ score }) => score >= minScore)
    .sort((a, b) => b.score - a.score)
    .map(({ article }) => article);
}

/**
 * Adds relevance scores to articles (for debugging/admin purposes).
 * Returns articles with a _relevanceScore property.
 */
export function addRelevanceScores(
  articles: NewsArticle[],
  market: Market
): Array<NewsArticle & { _relevanceScore?: number }> {
  return articles.map((article) => ({
    ...article,
    _relevanceScore: calculateRelevanceScore(article, market),
  }));
}
