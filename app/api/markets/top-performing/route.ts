import { NextResponse } from "next/server";
import { getTopPerformingMarkets } from "@/lib/topPerformingMarkets";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const data = await getTopPerformingMarkets(5);
  return NextResponse.json(data);
}
