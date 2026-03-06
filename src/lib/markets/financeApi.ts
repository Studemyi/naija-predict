/**
 * Finance API Integration
 * Fetches financial data (stock prices, forex rates, etc.) and converts to probability format
 */

import type { Market } from "@/types/db";
import type { ProbabilityPoint } from "./demoTrading";

export interface FinanceApiProvider {
  fetchMarketData(market: Market): Promise<ProbabilityPoint[]>;
  isAvailable(): boolean;
}

/**
 * Alpha Vantage provider (https://www.alphavantage.co/)
 */
export class AlphaVantageProvider implements FinanceApiProvider {
  private apiKey: string;
  private baseUrl = "https://www.alphavantage.co/query";

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async fetchMarketData(market: Market): Promise<ProbabilityPoint[]> {
    if (!this.isAvailable()) {
      throw new Error("Alpha Vantage API key not configured");
    }

    // Extract financial instrument from market
    const instrument = this.extractInstrument(market);
    if (!instrument) {
      throw new Error("Could not extract financial instrument from market");
    }

    try {
      // Fetch time series data
      const params = new URLSearchParams({
        function: "TIME_SERIES_DAILY",
        symbol: instrument.symbol,
        apikey: this.apiKey,
        outputsize: "compact"
      });

      const response = await fetch(`${this.baseUrl}?${params.toString()}`);

      if (!response.ok) {
        throw new Error(`Alpha Vantage error: ${response.status}`);
      }

      const data = await response.json();

      if (data["Error Message"] || data["Note"]) {
        throw new Error(data["Error Message"] || "API rate limit exceeded");
      }

      // Convert to probability points
      return this.convertTimeSeriesToProbability(data, market, instrument);
    } catch (error) {
      console.error("Error fetching finance data:", error);
      return [];
    }
  }

  private extractInstrument(market: Market): { symbol: string; type: "stock" | "forex" | "crypto" } | null {
    const title = market.title.toUpperCase();
    const tags = (market.tags || []).map((t) => t.toUpperCase());

    // Look for stock symbols (e.g., "GTB", "ZENITH", "ACCESS")
    const nigerianStocks = ["GTB", "ZENITH", "ACCESS", "UBA", "FIRSTBANK", "FBN"];
    for (const stock of nigerianStocks) {
      if (title.includes(stock) || tags.some((t) => t.includes(stock))) {
        return { symbol: stock, type: "stock" };
      }
    }

    // Look for forex pairs
    if (tags.some((t) => t.includes("NGN")) || tags.some((t) => t.includes("USD"))) {
      return { symbol: "USDNGN", type: "forex" };
    }

    // Look for crypto
    if (tags.some((t) => t.includes("BTC")) || tags.some((t) => t.includes("BITCOIN"))) {
      return { symbol: "BTC", type: "crypto" };
    }

    return null;
  }

  private convertTimeSeriesToProbability(
    data: Record<string, unknown>,
    market: Market,
    instrument: { symbol: string; type: string }
  ): ProbabilityPoint[] {
    const points: ProbabilityPoint[] = [];

    // Extract time series data
    const timeSeriesKey = Object.keys(data).find((k) => k.includes("Time Series"));
    if (!timeSeriesKey) {
      return [];
    }

    const timeSeries = data[timeSeriesKey] as Record<string, Record<string, string>>;
    const dates = Object.keys(timeSeries).sort();

    // Calculate probability based on price movements
    let previousPrice = 0;
    for (const date of dates) {
      const dayData = timeSeries[date];
      const closePrice = parseFloat(dayData["4. close"] || dayData["close"] || "0");

      if (closePrice === 0) continue;

      const timestamp = new Date(date).getTime();

      // Calculate probability based on price trend
      let probability = 50; // Neutral

      if (previousPrice > 0) {
        const priceChange = ((closePrice - previousPrice) / previousPrice) * 100;
        
        // Map price change to probability (positive change = higher YES probability)
        // Normalize to 0-100 range
        probability = 50 + Math.max(-40, Math.min(40, priceChange * 2));
      } else {
        // First data point - use current price relative to some baseline
        probability = 50;
      }

      points.push({
        t: timestamp,
        p: Math.max(10, Math.min(90, Math.round(probability)))
      });

      previousPrice = closePrice;
    }

    return points.sort((a, b) => a.t - b.t);
  }
}

/**
 * Yahoo Finance provider (using public API)
 */
export class YahooFinanceProvider implements FinanceApiProvider {
  private baseUrl = "https://query1.finance.yahoo.com/v8/finance/chart";

  isAvailable(): boolean {
    return true; // Public API, no key needed
  }

  async fetchMarketData(market: Market): Promise<ProbabilityPoint[]> {
    const instrument = this.extractInstrument(market);
    if (!instrument) {
      throw new Error("Could not extract financial instrument from market");
    }

    try {
      const symbol = instrument.symbol;
      const period1 = Math.floor((Date.now() - 30 * 24 * 60 * 60 * 1000) / 1000); // 30 days ago
      const period2 = Math.floor(Date.now() / 1000);

      const url = `${this.baseUrl}/${symbol}?period1=${period1}&period2=${period2}&interval=1d`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Yahoo Finance error: ${response.status}`);
      }

      const data = await response.json();
      return this.convertChartDataToProbability(data, market);
    } catch (error) {
      console.error("Error fetching Yahoo Finance data:", error);
      return [];
    }
  }

  private extractInstrument(market: Market): { symbol: string; type: "stock" | "forex" | "crypto" } | null {
    const title = market.title.toUpperCase();
    const tags = (market.tags || []).map((t) => t.toUpperCase());

    // Nigerian stocks (Yahoo Finance uses .NG suffix)
    const nigerianStocks: Record<string, string> = {
      "GTB": "GUARANTY.NG",
      "ZENITH": "ZENITHBANK.NG",
      "ACCESS": "ACCESS.NG",
      "UBA": "UBA.NG"
    };

    for (const [key, symbol] of Object.entries(nigerianStocks)) {
      if (title.includes(key) || tags.some((t) => t.includes(key))) {
        return { symbol, type: "stock" };
      }
    }

    // Forex
    if (tags.some((t) => t.includes("NGN")) || tags.some((t) => t.includes("USD"))) {
      return { symbol: "USDNGN=X", type: "forex" };
    }

    // Crypto
    if (tags.some((t) => t.includes("BTC")) || tags.some((t) => t.includes("BITCOIN"))) {
      return { symbol: "BTC-USD", type: "crypto" };
    }

    return null;
  }

  private convertChartDataToProbability(
    data: Record<string, unknown>,
    market: Market
  ): ProbabilityPoint[] {
    const points: ProbabilityPoint[] = [];

    const chart = data.chart as { result?: Array<{ timestamp?: number[]; indicators?: { quote?: Array<{ close?: number[] }> } }> };
    const result = chart?.result?.[0];
    
    if (!result?.timestamp || !result?.indicators?.quote?.[0]?.close) {
      return [];
    }

    const timestamps = result.timestamp;
    const closes = result.indicators.quote[0].close;

    let previousPrice = 0;
    for (let i = 0; i < timestamps.length; i++) {
      const timestamp = timestamps[i] * 1000; // Convert to milliseconds
      const closePrice = closes[i];

      if (!closePrice || closePrice === 0) continue;

      let probability = 50;

      if (previousPrice > 0) {
        const priceChange = ((closePrice - previousPrice) / previousPrice) * 100;
        probability = 50 + Math.max(-40, Math.min(40, priceChange * 2));
      }

      points.push({
        t: timestamp,
        p: Math.max(10, Math.min(90, Math.round(probability)))
      });

      previousPrice = closePrice;
    }

    return points.sort((a, b) => a.t - b.t);
  }
}

/**
 * Get the appropriate finance API provider based on configuration
 */
export function getFinanceApiProvider(): FinanceApiProvider | null {
  // Try Alpha Vantage first if API key is available
  const alphaVantageKey = process.env.FINANCE_API_KEY;
  if (alphaVantageKey) {
    return new AlphaVantageProvider(alphaVantageKey);
  }

  // Fallback to Yahoo Finance (public API)
  return new YahooFinanceProvider();
}
