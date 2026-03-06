/**
 * Sports API Integration
 * Fetches sports data (scores, odds, etc.) and converts to probability format
 */

import type { Market } from "@/types/db";
import type { ProbabilityPoint } from "./demoTrading";

export interface SportsApiProvider {
  fetchMarketData(market: Market): Promise<ProbabilityPoint[]>;
  isAvailable(): boolean;
}

/**
 * API-Football provider (https://www.api-football.com/)
 */
export class ApiFootballProvider implements SportsApiProvider {
  private apiKey: string;
  private baseUrl = "https://v3.football.api-sports.io";

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async fetchMarketData(market: Market): Promise<ProbabilityPoint[]> {
    if (!this.isAvailable()) {
      throw new Error("API-Football API key not configured");
    }

    // Extract team/match information from market title/tags
    const matchInfo = this.extractMatchInfo(market);
    if (!matchInfo) {
      throw new Error("Could not extract match information from market");
    }

    try {
      // Search for fixtures
      const fixturesUrl = `${this.baseUrl}/fixtures`;
      const searchParams = new URLSearchParams({
        search: matchInfo.searchTerm,
        league: matchInfo.leagueId || "",
        season: new Date().getFullYear().toString()
      });

      const response = await fetch(`${fixturesUrl}?${searchParams.toString()}`, {
        headers: {
          "x-rapidapi-key": this.apiKey,
          "x-rapidapi-host": "v3.football.api-sports.io"
        }
      });

      if (!response.ok) {
        throw new Error(`API-Football error: ${response.status}`);
      }

      const data = await response.json();
      const fixtures = data.response || [];

      if (fixtures.length === 0) {
        return [];
      }

      // Convert fixture data to probability points
      return this.convertFixturesToProbability(fixtures, market);
    } catch (error) {
      console.error("Error fetching sports data:", error);
      return [];
    }
  }

  private extractMatchInfo(market: Market): { searchTerm: string; leagueId?: string } | null {
    const title = market.title.toLowerCase();
    const tags = (market.tags || []).map((t) => t.toLowerCase());

    // Try to extract team names or match keywords
    const searchTerms: string[] = [];
    
    // Look for common Nigerian football terms
    if (tags.some((t) => t.includes("npfl"))) {
      searchTerms.push("NPFL");
    }
    if (tags.some((t) => t.includes("epl"))) {
      searchTerms.push("Premier League");
    }

    // Extract potential team names from title
    const words = title.split(/\s+/).filter((w) => w.length > 3);
    searchTerms.push(...words.slice(0, 3));

    return searchTerms.length > 0
      ? { searchTerm: searchTerms.join(" ") }
      : null;
  }

  private convertFixturesToProbability(
    fixtures: unknown[],
    market: Market
  ): ProbabilityPoint[] {
    const points: ProbabilityPoint[] = [];

    for (const fixture of fixtures) {
      const f = fixture as {
        fixture?: { id?: number; date?: string; status?: { long?: string } };
        teams?: { home?: { name?: string }; away?: { name?: string } };
        score?: { fulltime?: { home?: number; away?: number } };
        odds?: Array<{ value?: string; odd?: string }>;
      };

      if (!f.fixture?.date) continue;

      const timestamp = new Date(f.fixture.date).getTime();
      
      // Calculate probability from odds if available
      let probability = 50; // Default

      if (f.odds && f.odds.length > 0) {
        // Convert odds to probability
        const homeOdds = parseFloat(f.odds[0]?.odd || "2.0");
        const awayOdds = parseFloat(f.odds[1]?.odd || "2.0");
        
        if (homeOdds > 0 && awayOdds > 0) {
          const homeProb = (1 / homeOdds) * 100;
          const awayProb = (1 / awayOdds) * 100;
          const totalProb = homeProb + awayProb;
          
          if (totalProb > 0) {
            // Normalize to 0-100
            probability = Math.round((homeProb / totalProb) * 100);
          }
        }
      } else if (f.score?.fulltime) {
        // Use score to estimate probability
        const homeScore = f.score.fulltime.home || 0;
        const awayScore = f.score.fulltime.away || 0;
        const totalScore = homeScore + awayScore;
        
        if (totalScore > 0) {
          probability = Math.round((homeScore / totalScore) * 100);
        }
      }

      // Map to YES/NO probability based on market
      // For now, assume YES = home team wins
      points.push({
        t: timestamp,
        p: probability
      });
    }

    return points.sort((a, b) => a.t - b.t);
  }
}

/**
 * The Odds API provider (https://the-odds-api.com/)
 */
export class TheOddsApiProvider implements SportsApiProvider {
  private apiKey: string;
  private baseUrl = "https://api.the-odds-api.com/v4";

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async fetchMarketData(market: Market): Promise<ProbabilityPoint[]> {
    if (!this.isAvailable()) {
      throw new Error("The Odds API key not configured");
    }

    try {
      // Get odds for Nigerian markets
      const oddsUrl = `${this.baseUrl}/odds`;
      const params = new URLSearchParams({
        apiKey: this.apiKey,
        regions: "us",
        markets: "h2h", // Head-to-head
        oddsFormat: "decimal"
      });

      const response = await fetch(`${oddsUrl}?${params.toString()}`);

      if (!response.ok) {
        throw new Error(`The Odds API error: ${response.status}`);
      }

      const data = await response.json();
      
      // Convert odds to probability points
      return this.convertOddsToProbability(data, market);
    } catch (error) {
      console.error("Error fetching odds data:", error);
      return [];
    }
  }

  private convertOddsToProbability(
    oddsData: unknown[],
    market: Market
  ): ProbabilityPoint[] {
    const points: ProbabilityPoint[] = [];
    const now = Date.now();

    for (const event of oddsData) {
      const e = event as {
        commence_time?: string;
        bookmakers?: Array<{
          markets?: Array<{
            outcomes?: Array<{ name?: string; price?: number }>;
          }>;
        }>;
      };

      if (!e.commence_time) continue;

      const timestamp = new Date(e.commence_time).getTime();
      
      // Extract odds from first bookmaker
      const bookmaker = e.bookmakers?.[0];
      const marketData = bookmaker?.markets?.[0];
      const outcomes = marketData?.outcomes || [];

      if (outcomes.length >= 2) {
        const outcome1Price = outcomes[0]?.price || 2.0;
        const outcome2Price = outcomes[1]?.price || 2.0;

        // Convert decimal odds to probability
        const prob1 = (1 / outcome1Price) * 100;
        const prob2 = (1 / outcome2Price) * 100;
        const totalProb = prob1 + prob2;

        if (totalProb > 0) {
          const probability = Math.round((prob1 / totalProb) * 100);
          points.push({
            t: timestamp,
            p: Math.max(10, Math.min(90, probability))
          });
        }
      }
    }

    return points.sort((a, b) => a.t - b.t);
  }
}

/**
 * Get the appropriate sports API provider based on configuration
 */
export function getSportsApiProvider(): SportsApiProvider | null {
  // Try API-Football first
  const apiFootballKey = process.env.SPORTS_API_KEY;
  if (apiFootballKey) {
    // Check if it's API-Football format (RapidAPI key) or The Odds API
    if (apiFootballKey.startsWith("x-rapidapi-key") || apiFootballKey.length > 30) {
      return new ApiFootballProvider(apiFootballKey);
    } else {
      return new TheOddsApiProvider(apiFootballKey);
    }
  }

  return null;
}
