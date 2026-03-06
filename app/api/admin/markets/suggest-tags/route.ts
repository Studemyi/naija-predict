import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/auth";

const MAX_SUGGESTIONS = 12;

/**
 * Normalize a tag for comparison (lowercase, trim).
 */
function norm(t: string): string {
  return t.trim().toLowerCase();
}

/**
 * Extract meaningful words from text (letters/numbers, min length 2).
 */
function extractWords(text: string): Set<string> {
  const words = new Set<string>();
  const lower = text.toLowerCase();
  const matches = lower.matchAll(/\b[a-z0-9]{2,}\b/g);
  for (const m of matches) words.add(m[0]);
  return words;
}

/**
 * GET /api/admin/markets/suggest-tags?title=...&description=...&category=...
 * Returns tag suggestions for the given prediction context (admin-only).
 */
export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (auth instanceof NextResponse) return auth;
  const { supabase } = auth;

  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title") ?? "";
  const description = searchParams.get("description") ?? "";
  const category = (searchParams.get("category") ?? "").trim().toLowerCase();

  const contextText = [title, description, category].filter(Boolean).join(" ");
  const contextWords = extractWords(contextText);

  const { data: markets } = await supabase
    .from("markets")
    .select("tags, category")
    .not("tags", "is", null);

  type TagScore = { tag: string; score: number };
  const scores = new Map<string, number>();

  for (const m of markets ?? []) {
    const tags = (m.tags as string[] | null) ?? [];
    const cat = (m.category ?? "").toString().toLowerCase();
    const categoryMatch = category && cat === category;

    for (const t of tags) {
      const tag = norm(t);
      if (!tag) continue;
      let score = scores.get(tag) ?? 0;
      score += 1; // frequency
      if (categoryMatch) score += 2; // same category
      const tagInContext =
        contextWords.has(tag) ||
        title.toLowerCase().includes(tag) ||
        description.toLowerCase().includes(tag);
      if (tagInContext) score += 3; // appears in context
      scores.set(tag, score);
    }
  }

  const sorted: TagScore[] = Array.from(scores.entries())
    .map(([tag, score]) => ({ tag, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_SUGGESTIONS);

  return NextResponse.json({
    suggestions: sorted.map((s) => s.tag)
  });
}
