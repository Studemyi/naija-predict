import { NextResponse } from "next/server";
import { getTrendingMarkets } from "@/lib/trendingMarkets";
import { getSiteSetting } from "@/lib/siteSettings";

export const dynamic = "force-dynamic";

interface TrendingMarketsSettings {
  enabled?: boolean;
  limit?: number;
  window_hours?: number;
  min_views?: number;
  algorithm?: "views" | "volume" | "views_and_volume";
}

export async function GET(req: Request) {
  try {
    // Check if trending is enabled
    const trendingSettings = await getSiteSetting<TrendingMarketsSettings>("trending_markets");
    if (trendingSettings?.enabled === false) {
      return NextResponse.json({ markets: [] });
    }

    const options = {
      limit: trendingSettings?.limit ?? 4,
      windowHours: trendingSettings?.window_hours ?? 24,
      minViews: trendingSettings?.min_views ?? 1,
      algorithm: trendingSettings?.algorithm ?? "views"
    };

    const markets = await getTrendingMarkets(options);

    return NextResponse.json({ markets });
  } catch (error) {
    console.error("Error fetching trending markets:", error);
    return NextResponse.json(
      { error: "Failed to fetch trending markets" },
      { status: 500 }
    );
  }
}
