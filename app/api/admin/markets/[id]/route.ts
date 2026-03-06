import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

const ALLOWED_STATUSES = ["draft", "open", "closed", "settled", "voided"];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const body = (await req.json().catch(() => null)) as
    | {
        title?: string;
        description?: string | null;
        category?: string;
        tags?: string[];
        image_url?: string | null;
        resolution_source?: string | null;
        slug?: string | null;
        status?: string;
        closes_at?: string | null;
        min_stake?: number;
        max_stake?: number | null;
      }
    | null;

  if (!body) {
    return NextResponse.json(
      { error: "Invalid payload." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};

  if (body.title !== undefined) {
    const t = typeof body.title === "string" ? body.title.trim() : "";
    if (!t) {
      return NextResponse.json(
        { error: "Title cannot be empty." },
        { status: 400 }
      );
    }
    updates.title = t;
  }

  if (body.description !== undefined) {
    updates.description =
      typeof body.description === "string" ? body.description.trim() || null : null;
  }

  if (body.category !== undefined) {
    const allowed = ["sports", "politics", "entertainment", "finance", "other"];
    const c =
      typeof body.category === "string" ? body.category.trim().toLowerCase() : "";
    if (c && !allowed.includes(c)) {
      return NextResponse.json(
        { error: "Invalid category." },
        { status: 400 }
      );
    }
    if (c) updates.category = c;
  }

  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags)) {
      return NextResponse.json(
        { error: "tags must be an array of strings." },
        { status: 400 }
      );
    }
    updates.tags = body.tags.filter(
      (t): t is string => typeof t === "string" && t.trim() !== ""
    ).map((t) => t.trim());
  }

  if (body.image_url !== undefined) {
    updates.image_url =
      typeof body.image_url === "string" ? body.image_url.trim() || null : null;
  }

  if (body.resolution_source !== undefined) {
    updates.resolution_source =
      typeof body.resolution_source === "string"
        ? body.resolution_source.trim() || null
        : null;
  }

  if (body.slug !== undefined) {
    const slug =
      body.slug === null || body.slug === ""
        ? null
        : typeof body.slug === "string"
          ? body.slug.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") || null
          : null;
    if (slug !== null) {
      const { data: existing } = await supabase
        .from("markets")
        .select("id")
        .eq("slug", slug)
        .neq("id", params.id)
        .maybeSingle();
      if (existing) {
        return NextResponse.json(
          { error: "Slug already in use." },
          { status: 400 }
        );
      }
    }
    updates.slug = slug;
  }

  if (body.status !== undefined) {
    const s = typeof body.status === "string" ? body.status : "";
    if (!ALLOWED_STATUSES.includes(s)) {
      return NextResponse.json(
        { error: `Invalid status. Use one of: ${ALLOWED_STATUSES.join(", ")}.` },
        { status: 400 }
      );
    }
    updates.status = s;
  }

  if (body.closes_at !== undefined) {
    updates.closes_at = body.closes_at;
  }

  if (body.min_stake !== undefined) {
    const n = Number(body.min_stake);
    if (Number.isNaN(n) || n < 0) {
      return NextResponse.json(
        { error: "min_stake must be a non-negative number (naira)." },
        { status: 400 }
      );
    }
    updates.min_stake = Math.round(n * 100);
  }

  if (body.max_stake !== undefined) {
    if (body.max_stake === null) {
      updates.max_stake = null;
    } else {
      const n = Number(body.max_stake);
      if (Number.isNaN(n) || n < 0) {
        return NextResponse.json(
          { error: "max_stake must be a non-negative number (naira) or null." },
          { status: 400 }
        );
      }
      updates.max_stake = Math.round(n * 100);
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabase
    .from("markets")
    .update(updates)
    .eq("id", params.id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
