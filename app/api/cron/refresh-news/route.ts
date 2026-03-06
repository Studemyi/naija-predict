/**
 * Vercel Cron Job: Refresh Market News
 * Runs every 15-30 minutes to refresh news for all open markets
 * 
 * Configure in vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/refresh-news",
 *     "schedule": "0,20,40 * * * *"
 *   }]
 * }
 * 
 * Note: Cron schedule runs at minutes 0, 20, and 40 of every hour
 */

import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabaseService";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutes max

// Verify the request is from Vercel Cron
function verifyCronRequest(request: Request): boolean {
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${process.env.CRON_SECRET}`;
}

export async function GET(request: Request) {
  // Verify this is a legitimate cron request
  if (process.env.CRON_SECRET && !verifyCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createSupabaseServiceClient();

    // Get all open markets
    const { data: markets, error: marketsError } = await supabase
      .from("markets")
      .select("id")
      .eq("status", "open")
      .limit(100); // Limit to prevent timeout

    if (marketsError) {
      throw new Error(`Failed to fetch markets: ${marketsError.message}`);
    }

    if (!markets || markets.length === 0) {
      return NextResponse.json({
        message: "No open markets to refresh",
        refreshed: 0
      });
    }

    // Refresh news for each market
    let refreshed = 0;
    let errors = 0;

    for (const market of markets) {
      try {
        // Call the news API with force_refresh
        const newsUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/api/markets/${market.id}/news?force_refresh=true`;
        const response = await fetch(newsUrl, {
          headers: {
            "Content-Type": "application/json"
          }
        });

        if (response.ok) {
          refreshed++;
        } else {
          errors++;
          console.error(`Failed to refresh news for market ${market.id}: ${response.status}`);
        }
      } catch (error) {
        errors++;
        console.error(`Error refreshing news for market ${market.id}:`, error);
      }

      // Small delay to avoid rate limits
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    return NextResponse.json({
      message: "News refresh completed",
      total_markets: markets.length,
      refreshed,
      errors,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Error in news refresh cron job:", error);
    return NextResponse.json(
      {
        error: "Failed to refresh news",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
