/**
 * Curated list of verified Nigerian news sources
 * These are trusted, reputable news agencies in Nigeria
 */

export interface VerifiedSource {
  name: string;
  domain: string;
  category: "general" | "sports" | "politics" | "finance" | "entertainment";
  description?: string;
}

export const VERIFIED_NIGERIAN_SOURCES: VerifiedSource[] = [
  {
    name: "Punch",
    domain: "punchng.com",
    category: "general",
    description: "Leading Nigerian daily newspaper"
  },
  {
    name: "Vanguard",
    domain: "vanguardngr.com",
    category: "general",
    description: "Major Nigerian news publication"
  },
  {
    name: "The Nation",
    domain: "thenationonlineng.net",
    category: "general",
    description: "Nigerian daily newspaper"
  },
  {
    name: "Premium Times",
    domain: "premiumtimesng.com",
    category: "general",
    description: "Investigative journalism and news"
  },
  {
    name: "Channels TV",
    domain: "channelstv.com",
    category: "general",
    description: "Leading Nigerian television network"
  },
  {
    name: "The Cable",
    domain: "thecable.ng",
    category: "general",
    description: "Online news platform"
  },
  {
    name: "Guardian Nigeria",
    domain: "guardian.ng",
    category: "general",
    description: "Nigerian Guardian newspaper"
  },
  {
    name: "ThisDay",
    domain: "thisdaylive.com",
    category: "general",
    description: "Nigerian daily newspaper"
  },
  {
    name: "BusinessDay",
    domain: "businessday.ng",
    category: "finance",
    description: "Business and financial news"
  },
  {
    name: "Tribune Online",
    domain: "tribuneonlineng.com",
    category: "general",
    description: "Nigerian Tribune newspaper"
  },
  {
    name: "Daily Trust",
    domain: "dailytrust.com",
    category: "general",
    description: "Nigerian daily newspaper"
  },
  {
    name: "The Sun",
    domain: "sunnewsonline.com",
    category: "general",
    description: "Nigerian daily newspaper"
  }
];

/**
 * Get verified sources filtered by category
 */
export function getVerifiedSourcesByCategory(category?: string): VerifiedSource[] {
  if (!category) {
    return VERIFIED_NIGERIAN_SOURCES;
  }
  return VERIFIED_NIGERIAN_SOURCES.filter(
    (source) => source.category === category || source.category === "general"
  );
}

/**
 * Generate Google search URL for a market query
 */
export function generateGoogleSearchUrl(query: string, site?: string): string {
  const searchQuery = site ? `site:${site} ${query}` : query;
  return `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
}

/**
 * Generate verified sources search URL (searches across all verified sources)
 */
export function generateVerifiedSourcesSearchUrl(query: string): string {
  // Create a Google search with site: filters for verified sources
  const siteFilters = VERIFIED_NIGERIAN_SOURCES.map((s) => `site:${s.domain}`).join(" OR ");
  const searchQuery = `(${siteFilters}) ${query}`;
  return `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
}
