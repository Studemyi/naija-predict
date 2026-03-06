import { createSupabaseServerClient } from "@/lib/supabaseServer";
import dynamic from "next/dynamic";
import { redirect } from "next/navigation";
import { AdminPageHeader } from "../AdminPageHeader";
import { AdminTableSkeleton } from "../AdminTableSkeleton";
import type { AdminCommentRow } from "./AdminCommentsTable";

const AdminCommentsTable = dynamic(
  () => import("./AdminCommentsTable").then((m) => ({ default: m.AdminCommentsTable })),
  { loading: () => <AdminTableSkeleton /> }
);

export default async function AdminCommentsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("users")
    .select("is_admin")
    .eq("auth_user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!profile?.is_admin) {
    redirect("/markets");
  }

  const { data: comments } = await supabase
    .from("comments")
    .select(
      "id, market_id, user_id, body, status, created_at, moderated_by, moderation_reason"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  const commentRows = comments ?? [];
  const marketIds = Array.from(
    new Set(commentRows.map((c) => c.market_id as string))
  );
  const userIds = Array.from(
    new Set(commentRows.map((c) => c.user_id as string))
  );
  const moderatorIds = Array.from(
    new Set(
      commentRows
        .map((c) => c.moderated_by as string | null)
        .filter((v): v is string => !!v)
    )
  );

  let markets: { id: string; title: string; status: string }[] = [];
  let users: { id: string; email: string | null; display_name: string | null }[] =
    [];
  let moderators:
    | { id: string; email: string | null; display_name: string | null }[]
    | [] = [];

  if (marketIds.length > 0) {
    const { data } = await supabase
      .from("markets")
      .select("id, title, status")
      .in("id", marketIds);
    markets = (data ?? []) as { id: string; title: string; status: string }[];
  }

  if (userIds.length > 0) {
    const { data } = await supabase
      .from("users")
      .select("id, email, display_name")
      .in("id", userIds);
    users =
      (data ?? []) as {
        id: string;
        email: string | null;
        display_name: string | null;
      }[];
  }

  if (moderatorIds.length > 0) {
    const { data } = await supabase
      .from("users")
      .select("id, email, display_name")
      .in("id", moderatorIds);
    moderators =
      (data ?? []) as {
        id: string;
        email: string | null;
        display_name: string | null;
      }[];
  }

  const marketMap = new Map(markets.map((m) => [m.id, m.title]));
  const marketStatusMap = new Map(markets.map((m) => [m.id, m.status]));
  const userMap = new Map(
    users.map((u) => [
      u.id,
      u.display_name || u.email || u.id.slice(0, 8)
    ])
  );
  const moderatorMap = new Map(
    moderators.map((u) => [
      u.id,
      u.display_name || u.email || u.id.slice(0, 8)
    ])
  );

  const rows: AdminCommentRow[] = commentRows.map((c) => ({
    id: c.id as string,
    user_id: c.user_id as string,
    userLabel: userMap.get(c.user_id as string) ?? (c.user_id as string).slice(0, 8),
    market_id: c.market_id as string,
    marketTitle: marketMap.get(c.market_id as string) ?? "—",
    marketStatus: marketStatusMap.get(c.market_id as string) ?? "closed",
    body: (c.body as string) ?? "",
    status: (c.status as string) ?? "visible",
    created_at: c.created_at as string,
    moderated_by_label: c.moderated_by
      ? moderatorMap.get(c.moderated_by as string) ?? (c.moderated_by as string).slice(0, 8)
      : null,
    moderation_reason: (c.moderation_reason as string | null) ?? null
  }));

  const userFilterOptions = users.map((u) => ({
    id: u.id,
    label: u.display_name || u.email || u.id.slice(0, 8)
  }));

  const marketsForFilter = markets.map((m) => ({ id: m.id, title: m.title }));

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Comments"
        caption="Review and moderate user comments across all markets. Hide, edit, or delete content that breaks your rules."
      />

      <AdminCommentsTable rows={rows} markets={marketsForFilter} userIds={userFilterOptions} />
    </div>
  );
}

