import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { market_id?: string } | null;
  const marketId = body?.market_id;
  if (!marketId || typeof marketId !== "string") {
    return NextResponse.json({ error: "market_id required." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: market } = await supabase
    .from("markets")
    .select("id")
    .eq("id", marketId)
    .maybeSingle();

  if (!market) {
    return NextResponse.json({ error: "Market not found." }, { status: 404 });
  }

  const { error } = await supabase.from("market_views").insert({
    market_id: marketId,
    viewed_at: new Date().toISOString()
  });

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
