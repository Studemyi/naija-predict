/**
 * Demo Trading Data Generator
 * Generates realistic probability movements for markets without sufficient prediction data
 */

import type { Market } from "@/types/db";

export interface ProbabilityPoint {
  t: number; // timestamp
  p: number; // yes probability (0-100)
}

export interface DemoTradingOptions {
  market: Market;
  startProbability?: number; // Initial probability (default: 50)
  volatility?: number; // Volatility factor (0-1, default: 0.3)
  trendStrength?: number; // Trend strength (-1 to 1, default: 0)
  numPoints?: number; // Number of data points to generate
  intervalMinutes?: number; // Minutes between points (default: 15)
}

/**
 * Generates demo trading data for a market
 * Creates realistic probability movements based on market characteristics
 */
export function generateDemoTradingData(
  options: DemoTradingOptions
): ProbabilityPoint[] {
  const {
    market,
    startProbability = 50,
    volatility = 0.3,
    trendStrength = 0,
    numPoints = 20,
    intervalMinutes = 15
  } = options;

  const points: ProbabilityPoint[] = [];
  const now = Date.now();
  const startsAt = market.starts_at ? new Date(market.starts_at).getTime() : now - 24 * 60 * 60 * 1000;
  const closesAt = market.closes_at ? new Date(market.closes_at).getTime() : now + 24 * 60 * 60 * 1000;
  
  // Calculate time range
  const totalDuration = closesAt - startsAt;
  const intervalMs = intervalMinutes * 60 * 1000;
  
  // Adjust trend strength based on market category
  let adjustedTrendStrength = trendStrength;
  if (market.category === "sports") {
    // Sports markets tend to have more volatility
    adjustedTrendStrength *= 0.5;
  } else if (market.category === "politics") {
    // Political markets may have stronger trends
    adjustedTrendStrength *= 1.2;
  } else if (market.category === "finance") {
    // Financial markets have moderate trends
    adjustedTrendStrength *= 0.8;
  }

  let currentProbability = startProbability;
  let time = startsAt;

  // Generate points
  for (let i = 0; i < numPoints && time < closesAt; i++) {
    // Calculate time-based trend (stronger near closing)
    const timeProgress = (time - startsAt) / totalDuration;
    const timeBasedTrend = adjustedTrendStrength * (0.5 + timeProgress * 0.5);

    // Add random walk with mean reversion
    const meanReversion = (startProbability - currentProbability) * 0.1;
    const randomWalk = (Math.random() - 0.5) * volatility * 20;
    const trend = timeBasedTrend * 2;

    // Update probability
    currentProbability += meanReversion + randomWalk + trend;

    // Clamp to valid range
    currentProbability = Math.max(10, Math.min(90, currentProbability));

    // Add some category-specific patterns
    if (market.category === "sports") {
      // Sports markets can have sudden shifts
      if (Math.random() < 0.1) {
        currentProbability += (Math.random() - 0.5) * 15;
        currentProbability = Math.max(10, Math.min(90, currentProbability));
      }
    } else if (market.category === "politics") {
      // Political markets have gradual trends
      currentProbability += trend * 0.5;
      currentProbability = Math.max(15, Math.min(85, currentProbability));
    }

    points.push({
      t: time,
      p: Math.round(currentProbability)
    });

    time += intervalMs;
  }

  return points;
}

/**
 * Generates demo data that fills gaps in existing prediction data
 * Merges with real prediction data to create a complete timeline
 */
export function generateDemoDataForGaps(
  existingPoints: ProbabilityPoint[],
  options: DemoTradingOptions
): ProbabilityPoint[] {
  if (existingPoints.length === 0) {
    return generateDemoTradingData(options);
  }

  const { market } = options;
  const startsAt = market.starts_at ? new Date(market.starts_at).getTime() : existingPoints[0]?.t || Date.now();
  const closesAt = market.closes_at ? new Date(market.closes_at).getTime() : Date.now();
  
  // Sort existing points by time
  const sorted = [...existingPoints].sort((a, b) => a.t - b.t);
  const firstPoint = sorted[0];
  const lastPoint = sorted[sorted.length - 1];
  
  const demoPoints: ProbabilityPoint[] = [];
  const intervalMs = (options.intervalMinutes || 15) * 60 * 1000;

  // Fill gap before first point
  if (firstPoint.t > startsAt) {
    const gapDuration = firstPoint.t - startsAt;
    const numGapPoints = Math.floor(gapDuration / intervalMs);
    
    if (numGapPoints > 0) {
      const startProb = options.startProbability || 50;
      const gapPoints = generateDemoTradingData({
        ...options,
        startProbability: startProb,
        numPoints: numGapPoints,
        trendStrength: (firstPoint.p - startProb) / numGapPoints / 10
      });
      
      // Adjust timestamps to fill the gap
      const timeStep = gapDuration / numGapPoints;
      gapPoints.forEach((point, i) => {
        demoPoints.push({
          t: startsAt + i * timeStep,
          p: point.p
        });
      });
    }
  }

  // Fill gaps between existing points
  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i];
    const next = sorted[i + 1];
    const gap = next.t - current.t;
    
    if (gap > intervalMs * 2) {
      // There's a significant gap, fill it
      const numGapPoints = Math.floor(gap / intervalMs) - 1;
      
      if (numGapPoints > 0) {
        const trend = (next.p - current.p) / numGapPoints;
        for (let j = 1; j <= numGapPoints; j++) {
          const interpolatedProb = current.p + (trend * j);
          const noise = (Math.random() - 0.5) * (options.volatility || 0.3) * 10;
          demoPoints.push({
            t: current.t + (gap * j / (numGapPoints + 1)),
            p: Math.max(10, Math.min(90, Math.round(interpolatedProb + noise)))
          });
        }
      }
    }
  }

  // Fill gap after last point (if market hasn't closed)
  if (lastPoint.t < closesAt && closesAt > Date.now()) {
    const gapDuration = Math.min(closesAt - lastPoint.t, Date.now() - lastPoint.t);
    const numGapPoints = Math.floor(gapDuration / intervalMs);
    
    if (numGapPoints > 0) {
      const trend = options.trendStrength || 0;
      for (let i = 1; i <= numGapPoints; i++) {
        const timeProgress = i / numGapPoints;
        const trendEffect = trend * timeProgress * 5;
        const noise = (Math.random() - 0.5) * (options.volatility || 0.3) * 10;
        demoPoints.push({
          t: lastPoint.t + (intervalMs * i),
          p: Math.max(10, Math.min(90, Math.round(lastPoint.p + trendEffect + noise)))
        });
      }
    }
  }

  // Merge and sort all points
  const allPoints = [...sorted, ...demoPoints].sort((a, b) => a.t - b.t);
  
  return allPoints;
}

/**
 * Estimates initial probability based on market characteristics
 */
export function estimateInitialProbability(market: Market): number {
  // Base probability
  let prob = 50;

  // Adjust based on category
  if (market.category === "sports") {
    // Sports markets often start near 50/50
    prob = 50 + (Math.random() - 0.5) * 10;
  } else if (market.category === "politics") {
    // Political markets may have initial bias
    prob = 45 + Math.random() * 20;
  } else if (market.category === "finance") {
    // Financial markets tend to be more balanced
    prob = 48 + Math.random() * 8;
  }

  return Math.max(20, Math.min(80, Math.round(prob)));
}
