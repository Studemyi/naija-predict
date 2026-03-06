"use client";

import { useEffect, useRef } from "react";

interface TrackMarketViewProps {
  marketId: string;
}

export function TrackMarketView({ marketId }: TrackMarketViewProps) {
  const sent = useRef(false);

  useEffect(() => {
    if (!marketId || sent.current) return;
    sent.current = true;
    fetch("/api/track-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ market_id: marketId })
    }).catch(() => {});
  }, [marketId]);

  return null;
}
