import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { getSupabaseServiceClientIfAvailable } from "@/lib/supabaseService";
import { computeRatioPct } from "@/lib/ratioPct";
import type { Market, MarketOutcome } from "@/types/db";
import type { MarketComment } from "@/components/markets/MarketComments";
import { MarketDetailClient } from "./MarketDetailClient";

interface Props {
  params: Promise<{ slug: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  const isUuid = UUID_REGEX.test(slug);
  const { data: market } = await supabase
    .from("markets")
    .select("title, description, image_url")
    .eq(isUuid ? "id" : "slug", slug)
    .maybeSingle();
  if (!market) return { title: "Market" };
  const title = market.title;
  const description =
    (market.description as string)?.slice(0, 160) ?? `${market.title} – Predict on Naija Predict`;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return {
    title: `${title} – Naija Predict`,
    description,
    openGraph: {
      title: `${title} – Naija Predict`,
      description,
      type: "website",
      ...(market.image_url && { images: [market.image_url] }),
      ...(siteUrl && { url: `${siteUrl}/markets/${slug}` })
    },
    twitter: {
      card: market.image_url ? "summary_large_image" : "summary",
      title: `${title} – Naija Predict`,
      description
    }
  };
}

export default async function MarketDetailPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();
  const volumeClient = getSupabaseServiceClientIfAvailable() ?? supabase;
  const commentsClient = getSupabaseServiceClientIfAvailable();
  const isUuid = UUID_REGEX.test(slug);

  // Parallel group 1: auth + market (independent)
  const [userRes, marketRes] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("markets")
      .select("*")
      .eq(isUuid ? "id" : "slug", slug)
      .maybeSingle()
  ]);

  const market = marketRes.data;
  if (!market) {
    if (process.env.NODE_ENV !== "production") {
      console.error(
        "MarketDetailPage: market not found for slug",
        slug,
        "isUuid=",
        isUuid
      );
    }
    notFound();
  }

  const typedMarket = market as Market;

  // Parallel group 2: outcomes, volume, comments, user profile
  // Use single comment query - prefer service client if available for admin visibility
  const commentQueryClient = commentsClient ?? supabase;
  const [outcomesRes, predVolumeRes, commentsRes, profileRes] = await Promise.all([
    supabase
      .from("market_outcomes")
      .select("*")
      .eq("market_id", market.id)
      .order("created_at", { ascending: true }),
    volumeClient
      .from("predictions")
      .select("market_outcome_id, stake_amount")
      .eq("market_id", typedMarket.id),
    commentQueryClient
      .from("comments")
      .select(
        "id, market_id, user_id, body, status, edited_by_user, edited_at, created_at, moderated_by, moderation_reason, parent_comment_id"
      )
      .eq("market_id", typedMarket.id)
      .order("created_at", { ascending: true }),
    userRes.data.user
      ? supabase
          .from("users")
          .select("id, is_admin")
          .eq("auth_user_id", userRes.data.user.id)
          .limit(1)
          .maybeSingle()
      : Promise.resolve({ data: null })
  ]);

  const user = userRes.data.user;
  const outcomes = outcomesRes.data ?? [];
  const rawOutcomes = outcomes as MarketOutcome[];
  const predVolume = predVolumeRes.data ?? [];
  const profile = profileRes.data;

  let currentUserId: string | null = null;
  let isAdmin = false;
  if (profile) {
    currentUserId = profile.id as string;
    isAdmin = !!profile.is_admin;
  }

  // Deduplicate outcomes by label
  const seenLabels = new Set<string>();
  const typedOutcomes = rawOutcomes.filter((o) => {
    const key = o.label.trim().toUpperCase();
    if (seenLabels.has(key)) return false;
    seenLabels.add(key);
    return true;
  });

  let volumeByOutcome: { label: string; volume: number }[] | null = null;
  let totalVolumeKobo = 0;

  if (rawOutcomes.length >= 2) {
    const byLabel = new Map<string, number>();
    for (const o of typedOutcomes) {
      byLabel.set(o.label.trim().toUpperCase(), 0);
    }
    for (const p of predVolume) {
      const typed = p as { market_outcome_id: string; stake_amount: number };
      const outcome = rawOutcomes.find((o) => o.id === typed.market_outcome_id);
      if (outcome) {
        const label = outcome.label.trim().toUpperCase();
        const vol = (byLabel.get(label) ?? 0) + Number(typed.stake_amount);
        byLabel.set(label, vol);
        totalVolumeKobo += Number(typed.stake_amount);
      }
    }
    volumeByOutcome = [...byLabel.entries()].map(([label, volume]) => ({
      label,
      volume
    }));
  }

  const ratioPct = computeRatioPct(
    volumeByOutcome,
    typedOutcomes.length >= 2 ? typedOutcomes : null
  );

  // Filter to only visible comments for non-admins (admins see all)
  const allComments = commentsRes.data ?? [];
  const comments = isAdmin
    ? allComments
    : allComments.filter((c) => {
        const status = c.status;
        return !status || status === "visible";
      });

  // Fetch user display names for comments (single query after comments)
  const userIds = [...new Set(comments.map((c) => c.user_id))];
  const userMap = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: users } = await supabase
      .from("users")
      .select("id, display_name, email")
      .in("id", userIds);
    for (const u of users ?? []) {
      userMap.set(u.id, u.display_name || u.email || "User");
    }
  }

  // Fetch like counts and current user's likes
  const commentIds = comments.map((c) => c.id);
  let likeCounts = new Map<string, number>();
  let userLikedIds = new Set<string>();
  
  if (commentIds.length > 0) {
    // Always fetch likes to get counts, even if user not logged in
    const likesClient = getSupabaseServiceClientIfAvailable() ?? supabase;
    const { data: likes } = await likesClient
      .from("comment_likes")
      .select("comment_id, user_id")
      .in("comment_id", commentIds);
    
    if (likes) {
      for (const like of likes) {
        // Count likes per comment
        likeCounts.set(like.comment_id, (likeCounts.get(like.comment_id) ?? 0) + 1);
        // Track if current user liked this comment (only if logged in)
        if (currentUserId && like.user_id === currentUserId) {
          userLikedIds.add(like.comment_id);
        }
      }
    }
  }

  const initialComments = comments.map((c) => ({
    ...c,
    userDisplayName: userMap.get(c.user_id) || "User",
    likeCount: likeCounts.get(c.id) ?? 0,
    isLiked: userLikedIds.has(c.id)
  })) as MarketComment[];

  return (
    <MarketDetailClient
      market={typedMarket}
      outcomes={typedOutcomes}
      volumeByOutcome={volumeByOutcome}
      totalVolumeKobo={totalVolumeKobo}
      ratioPct={ratioPct}
      currentUserId={currentUserId}
      isAdmin={isAdmin}
      initialComments={initialComments}
    />
  );
}

