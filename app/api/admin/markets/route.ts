import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

type OutcomeInput = {
  label: string;
  odds: string;
};

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase, profile } = auth;

  const body = (await req.json().catch(() => null)) as
    | {
        title?: string;
        description?: string;
        category?: string;
        imageUrl?: string | null;
        closesAt?: string | null;
        minStake?: number;
        maxStake?: number | null;
        outcomes?: OutcomeInput[];
        tags?: string[];
        slug?: string | null;
      }
    | null;

  if (!body || !body.title || !body.category || !body.outcomes) {
    return NextResponse.json(
      { error: "Missing required fields (title, category, outcomes)." },
      { status: 400 }
    );
  }

  const minStake = body.minStake && body.minStake > 0 ? body.minStake : 100;
  const maxStake = body.maxStake ?? null;
  const closesAt = body.closesAt ?? null;

  let slug: string | null = null;
  if (body.slug !== undefined && body.slug !== null && body.slug !== "") {
    const raw = String(body.slug).trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    slug = raw || null;
  }
  if (slug === null && body.title) {
    const base = body.title.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    slug = base || null;
  }
  if (slug) {
    let candidate = slug;
    let suffix = 0;
    while (true) {
      const { data: existing } = await supabase
        .from("markets")
        .select("id")
        .eq("slug", candidate)
        .maybeSingle();
      if (!existing) {
        slug = candidate;
        break;
      }
      suffix += 1;
      candidate = `${slug}-${suffix}`;
    }
  }

  const tags = Array.isArray(body.tags)
    ? body.tags.filter((t): t is string => typeof t === "string" && t.trim() !== "").map((t) => t.trim())
    : [];

  const cleanedOutcomes = body.outcomes
    .filter((o) => o.label && o.odds)
    .map((o) => ({
      label: o.label.trim(),
      odds: Number(o.odds)
    }));

  if (cleanedOutcomes.length < 2) {
    return NextResponse.json(
      { error: "At least two valid outcomes are required." },
      { status: 400 }
    );
  }

  const { data: market, error: marketError } = await supabase
    .from("markets")
    .insert({
      title: body.title,
      description: body.description ?? null,
      category: body.category,
      image_url: body.imageUrl?.trim() || null,
      closes_at: closesAt,
      min_stake: minStake * 100, // store in kobo
      max_stake: maxStake ? maxStake * 100 : null,
      status: "open",
      created_by: profile.id,
      slug,
      tags: tags.length > 0 ? tags : null
    })
    .select("*")
    .single();

  if (marketError || !market) {
    return NextResponse.json(
      { error: marketError?.message ?? "Failed to create market." },
      { status: 500 }
    );
  }

  const outcomesToInsert = cleanedOutcomes.map((o) => ({
    market_id: market.id,
    label: o.label,
    odds: o.odds
  }));

  const { error: outcomesError } = await supabase
    .from("market_outcomes")
    .insert(outcomesToInsert);

  if (outcomesError) {
    return NextResponse.json(
      { error: outcomesError.message },
      { status: 500 }
    );
  }

  return NextResponse.json(market, { status: 201 });
}

