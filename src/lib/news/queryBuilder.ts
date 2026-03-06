import type { Market } from "@/types/db";

/**
 * Builds a search query from a market's metadata.
 * Uses title, category, and tags to create a relevant search term.
 */
export function buildNewsQueryFromMarket(market: Market): string {
  const parts: string[] = [];

  // Add Nigeria context for better results
  parts.push("Nigeria");

  // Add category-specific hints
  if (market.category === "sports") {
    parts.push("NPFL");
  } else if (market.category === "politics") {
    parts.push("Nigerian politics");
  } else if (market.category === "finance") {
    parts.push("Nigerian economy");
  }

  // Add main title (clean it up)
  const titleWords = market.title
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 5); // Limit to 5 key words
  parts.push(...titleWords);

  // Add tags if available
  if (market.tags && market.tags.length > 0) {
    const relevantTags = market.tags
      .filter((t) => t.length > 2)
      .slice(0, 2); // Limit to 2 tags
    parts.push(...relevantTags);
  }

  // Join and clean up
  return parts
    .filter((p) => p.trim().length > 0)
    .join(" ")
    .substring(0, 100); // Limit total length
}
