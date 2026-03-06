/**
 * Data Source Detection and Management
 * Determines which external data sources to use based on market characteristics
 */

import type { Market } from "@/types/db";

export type DataSourceType = "sports" | "finance" | "politics" | "demo" | "predictions";

export interface DataSourceConfig {
  type: DataSourceType;
  enabled: boolean;
  priority: number; // Lower number = higher priority
  apiKey?: string;
  config?: Record<string, unknown>;
}

export interface MarketDataSource {
  market_id: string;
  source_type: DataSourceType;
  source_config: Record<string, unknown>;
  enabled: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Detects the appropriate data source type for a market based on category and tags
 */
export function detectDataSourceType(market: Market): DataSourceType {
  const category = market.category?.toLowerCase() || "";
  const tags = (market.tags || []).map((t) => t.toLowerCase());

  // Sports markets
  if (
    category === "sports" ||
    tags.some((t) => 
      t.includes("football") || 
      t.includes("soccer") || 
      t.includes("basketball") ||
      t.includes("cricket") ||
      t.includes("tennis") ||
      t.includes("nfl") ||
      t.includes("nba") ||
      t.includes("epl") ||
      t.includes("npfl")
    )
  ) {
    return "sports";
  }

  // Finance markets
  if (
    category === "finance" ||
    tags.some((t) =>
      t.includes("stock") ||
      t.includes("forex") ||
      t.includes("crypto") ||
      t.includes("currency") ||
      t.includes("ngn") ||
      t.includes("usd") ||
      t.includes("bitcoin") ||
      t.includes("nse")
    )
  ) {
    return "finance";
  }

  // Politics markets
  if (
    category === "politics" ||
    tags.some((t) =>
      t.includes("election") ||
      t.includes("president") ||
      t.includes("governor") ||
      t.includes("senate") ||
      t.includes("inec") ||
      t.includes("apc") ||
      t.includes("pdp")
    )
  ) {
    return "politics";
  }

  // Default to demo/predictions
  return "predictions";
}

/**
 * Gets the default data source configuration for a market
 */
export function getDefaultDataSourceConfig(market: Market): DataSourceConfig {
  const sourceType = detectDataSourceType(market);

  const configs: Record<DataSourceType, DataSourceConfig> = {
    sports: {
      type: "sports",
      enabled: !!process.env.SPORTS_API_KEY,
      priority: 1,
      apiKey: process.env.SPORTS_API_KEY,
      config: {
        provider: "api-football", // or "the-odds-api"
        country: "ng"
      }
    },
    finance: {
      type: "finance",
      enabled: !!process.env.FINANCE_API_KEY,
      priority: 1,
      apiKey: process.env.FINANCE_API_KEY,
      config: {
        provider: "alpha-vantage", // or "yahoo-finance"
        currency: "NGN"
      }
    },
    politics: {
      type: "politics",
      enabled: false, // No default API for politics
      priority: 2,
      config: {
        provider: "custom"
      }
    },
    demo: {
      type: "demo",
      enabled: true,
      priority: 3,
      config: {}
    },
    predictions: {
      type: "predictions",
      enabled: true,
      priority: 0, // Highest priority - use real prediction data first
      config: {}
    }
  };

  return configs[sourceType] || configs.predictions;
}

/**
 * Determines if external data sources should be used for a market
 */
export function shouldUseExternalData(market: Market): boolean {
  const sourceType = detectDataSourceType(market);
  const config = getDefaultDataSourceConfig(market);

  // Always prefer predictions if available
  if (sourceType === "predictions") {
    return false;
  }

  // Use external data if enabled and API key is available
  return config.enabled && !!config.apiKey;
}

/**
 * Gets all available data sources for a market (ordered by priority)
 */
export function getAvailableDataSources(market: Market): DataSourceConfig[] {
  const sources: DataSourceConfig[] = [];

  // Always include predictions (highest priority)
  sources.push({
    type: "predictions",
    enabled: true,
    priority: 0
  });

  // Add external data source if available
  const externalType = detectDataSourceType(market);
  if (externalType !== "predictions") {
    const externalConfig = getDefaultDataSourceConfig(market);
    if (externalConfig.enabled) {
      sources.push(externalConfig);
    }
  }

  // Always include demo as fallback
  sources.push({
    type: "demo",
    enabled: true,
    priority: 10
  });

  // Sort by priority
  return sources.sort((a, b) => a.priority - b.priority);
}
