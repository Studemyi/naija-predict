"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";
import { Heart } from "lucide-react";

type CommentStatus = "visible" | "hidden" | "deleted" | "edited";

export type MarketComment = {
  id: string;
  market_id: string;
  user_id: string;
  body: string;
  status: CommentStatus;
  edited_by_user: boolean;
  edited_at: string | null;
  created_at: string;
  moderated_by: string | null;
  moderation_reason: string | null;
  parent_comment_id?: string | null;
  userDisplayName?: string;
  likeCount?: number;
  isLiked?: boolean;
};

interface MarketCommentsProps {
  marketId: string;
  currentUserId: string | null;
  isAdmin: boolean;
  initialComments: MarketComment[];
}

export function MarketComments({
  marketId,
  currentUserId,
  isAdmin,
  initialComments
}: MarketCommentsProps) {
  const [comments, setComments] = useState<MarketComment[]>(() =>
    [...initialComments].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
  );
  const [body, setBody] = useState("");
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [likingId, setLikingId] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [userNames, setUserNames] = useState<Map<string, string>>(new Map());
  const optimisticLikesRef = useRef<Map<string, { isLiked: boolean; likeCount: number }>>(new Map());

  // Memoize comment IDs string for efficient dependency tracking
  const commentIdsString = useMemo(() => comments.map((c) => c.id).sort().join(","), [comments.map((c) => c.id).join(",")]);

  // Fetch user names and like counts on mount and when comments change
  useEffect(() => {

    const supabase = createSupabaseBrowserClient();
    const userIds = [...new Set(comments.map((c) => c.user_id))];
    const commentIds = comments.map((c) => c.id);
    if (userIds.length === 0 || commentIds.length === 0) return;

    let cancelled = false;

    // Combine user names fetch with like data fetch (single query for likes)
    Promise.all([
      supabase
        .from("users")
        .select("id, display_name, email")
        .in("id", userIds)
        .then(({ data }) => {
          if (cancelled) return;
          const map = new Map<string, string>();
          for (const u of data ?? []) {
            map.set(u.id, u.display_name || u.email || "User");
          }
          setUserNames(map);
        }),
      // Single query for all likes (counts + user's likes)
      supabase
        .from("comment_likes")
        .select("comment_id, user_id")
        .in("comment_id", commentIds)
        .then(({ data }) => {
          if (cancelled) return;
          const counts = new Map<string, number>();
          const likedIds = new Set<string>();
          const fetchedCommentIds = new Set<string>(); // Track which comments we fetched data for
          
          for (const l of data ?? []) {
            fetchedCommentIds.add(l.comment_id);
            // Count likes per comment
            counts.set(l.comment_id, (counts.get(l.comment_id) ?? 0) + 1);
            // Track if current user liked this comment
            if (currentUserId && l.user_id === currentUserId) {
              likedIds.add(l.comment_id);
            }
          }
          
          setComments((prev) =>
            prev.map((c) => {
              // Preserve optimistic updates if they exist
              const optimistic = optimisticLikesRef.current.get(c.id);
              if (optimistic) {
                return {
                  ...c,
                  likeCount: optimistic.likeCount,
                  isLiked: optimistic.isLiked
                };
              }
              
              // Only update if we fetched data for this comment
              // This prevents overwriting server-side data with incomplete client-side data
              if (fetchedCommentIds.has(c.id)) {
                const fetchedLikeCount = counts.get(c.id) ?? 0;
                const fetchedIsLiked = likedIds.has(c.id);
                
                return {
                  ...c,
                  likeCount: fetchedLikeCount,
                  isLiked: fetchedIsLiked
                };
              }
              
              // No fetched data for this comment - preserve existing server-side data
              return c;
            })
          );
        })
    ]);

    return () => {
      cancelled = true;
    };
  }, [commentIdsString, currentUserId]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`comments:${marketId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "comments",
          filter: `market_id=eq.${marketId}`
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const next = payload.new as unknown as MarketComment;
            setComments((prev) => {
              if (prev.some((c) => c.id === next.id)) return prev;
              // Non-admins only see visible comments (RLS also enforces this on fetch)
              if (!isAdmin && next.status !== "visible") return prev;
              return [...prev, { ...next, likeCount: 0, isLiked: false }].sort(
                (a, b) =>
                  new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
              );
            });
          } else if (payload.eventType === "UPDATE") {
            const next = payload.new as unknown as MarketComment;
            setComments((prev) => {
              const existing = prev.find((c) => c.id === next.id);
              if (!existing && (!isAdmin && next.status !== "visible")) {
                return prev;
              }
              let updated = prev.map((c) =>
                c.id === next.id ? { ...next, likeCount: c.likeCount ?? 0, isLiked: c.isLiked ?? false } : c
              );
              if (!isAdmin && next.status !== "visible") {
                updated = updated.filter((c) => c.id !== next.id);
              }
              return updated.sort(
                (a, b) =>
                  new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
              );
            });
          } else if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as { id: string }).id;
            setComments((prev) => prev.filter((c) => c.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [marketId, isAdmin]);

  const canPost = useMemo(
    () => !!currentUserId && body.trim().length > 0 && !isSubmitting,
    [body, currentUserId, isSubmitting]
  );

  async function handleEditComment(c: MarketComment) {
    if (!currentUserId || c.user_id !== currentUserId || c.status !== "visible") {
      return;
    }
    const nextBody = window
      .prompt("Edit your comment:", c.body)
      ?.trim();
    if (!nextBody || nextBody === c.body) return;

    setInlineError(null);
    setEditingId(c.id);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("comments")
        .update({
          body: nextBody,
          edited_by_user: true,
          edited_at: new Date().toISOString()
        })
        .eq("id", c.id);

      if (error) {
        console.error("Failed to edit comment", error);
        setInlineError("Could not save your edit. Please try again.");
        return;
      }

      setComments((prev) =>
        prev.map((row) =>
          row.id === c.id
            ? {
                ...row,
                body: nextBody,
                edited_by_user: true,
                edited_at: new Date().toISOString()
              }
            : row
        )
      );
    } finally {
      setEditingId(null);
    }
  }

  async function handleDeleteComment(c: MarketComment) {
    if (!currentUserId || c.user_id !== currentUserId) {
      return;
    }
    if (!window.confirm("Delete this comment? This cannot be undone.")) {
      return;
    }

    setInlineError(null);
    setDeletingId(c.id);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", c.id);

      if (error) {
        console.error("Failed to delete comment", error);
        setInlineError("Could not delete your comment. Please try again.");
        return;
      }

      setComments((prev) => prev.filter((row) => row.id !== c.id));
    } finally {
      setDeletingId(null);
    }
  }

  async function handleLike(commentId: string) {
    if (!currentUserId || likingId) return;
    
    const comment = comments.find((c) => c.id === commentId);
    if (!comment) return;
    
    const isLiked = comment.isLiked ?? false;
    const newIsLiked = !isLiked;
    const newLikeCount = isLiked
      ? Math.max(0, (comment.likeCount ?? 0) - 1)
      : (comment.likeCount ?? 0) + 1;
    
    // Store optimistic update in ref
    optimisticLikesRef.current.set(commentId, {
      isLiked: newIsLiked,
      likeCount: newLikeCount
    });
    
    // Optimistically update UI immediately
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? {
              ...c,
              isLiked: newIsLiked,
              likeCount: newLikeCount
            }
          : c
      )
    );
    
    setLikingId(commentId);
    
    try {
      const supabase = createSupabaseBrowserClient();

      if (isLiked) {
        // Unlike: delete the like
        await supabase
          .from("comment_likes")
          .delete()
          .eq("comment_id", commentId)
          .eq("user_id", currentUserId);
        
        // Verify deletion by checking if like still exists
        const { data: verifyLike } = await supabase
          .from("comment_likes")
          .select("id")
          .eq("comment_id", commentId)
          .eq("user_id", currentUserId)
          .maybeSingle();
        
        if (verifyLike) {
          // Like still exists - deletion failed, revert
          optimisticLikesRef.current.delete(commentId);
          setComments((prev) =>
            prev.map((c) =>
              c.id === commentId
                ? {
                    ...c,
                    isLiked: true,
                    likeCount: (c.likeCount ?? 0) + 1
                  }
                : c
            )
          );
        } else {
          // Deletion succeeded - keep optimistic update
          setTimeout(() => {
            optimisticLikesRef.current.delete(commentId);
          }, 1000);
        }
      } else {
        // Like: insert the like
        await supabase
          .from("comment_likes")
          .insert({
            comment_id: commentId,
            user_id: currentUserId
          });
        
        // Always verify by querying - ignore error object completely
        const { data: verifyLike } = await supabase
          .from("comment_likes")
          .select("id")
          .eq("comment_id", commentId)
          .eq("user_id", currentUserId)
          .maybeSingle();
        
        if (verifyLike) {
          // Like exists - insert succeeded, keep optimistic update
          setTimeout(() => {
            optimisticLikesRef.current.delete(commentId);
          }, 1000);
        } else {
          // Like doesn't exist - insert failed, revert
          optimisticLikesRef.current.delete(commentId);
          setComments((prev) =>
            prev.map((c) =>
              c.id === commentId
                ? {
                    ...c,
                    isLiked: false,
                    likeCount: Math.max(0, (c.likeCount ?? 0) - 1)
                  }
                : c
            )
          );
        }
      }
    } catch (err) {
      console.error("Error in handleLike:", err);
      // Remove from optimistic ref and revert
      optimisticLikesRef.current.delete(commentId);
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? {
                ...c,
                isLiked: isLiked,
                likeCount: comment.likeCount ?? 0
              }
            : c
        )
      );
    } finally {
      setLikingId(null);
    }
  }

  async function handleReply(commentId: string) {
    if (!currentUserId || !replyBody.trim()) return;
    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error, data } = await supabase
        .from("comments")
        .insert({
          market_id: marketId,
          user_id: currentUserId,
          body: replyBody.trim(),
          parent_comment_id: commentId
        })
        .select("*")
        .single();

      if (error) {
        console.error("Failed to post reply", error);
        return;
      }

      const created = data as unknown as MarketComment;
      setComments((prev) =>
        [...prev, { ...created, likeCount: 0, isLiked: false }].sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
      );
      setReplyBody("");
      setReplyingToId(null);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canPost || !currentUserId) return;

    const text = body.trim();
    if (!text) return;

    setIsSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error, data } = await supabase
        .from("comments")
        .insert({
          market_id: marketId,
          user_id: currentUserId,
          body: text
        })
        .select("*")
        .single();

      if (error) {
        console.error("Failed to post comment", error);
        return;
      }

      const created = data as unknown as MarketComment;
      setComments((prev) =>
        [...prev, { ...created, likeCount: 0, isLiked: false }].sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
      );
      setBody("");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Organize comments into tree structure
  const rootComments = comments.filter((c) => !c.parent_comment_id);
  const repliesByParent = new Map<string, MarketComment[]>();
  for (const c of comments) {
    if (c.parent_comment_id) {
      const replies = repliesByParent.get(c.parent_comment_id) ?? [];
      replies.push(c);
      repliesByParent.set(c.parent_comment_id, replies);
    }
  }

  function renderComment(c: MarketComment, depth = 0) {
    const isMine = currentUserId && c.user_id === currentUserId;
    const isHidden = c.status === "hidden";
    const isDeleted = c.status === "deleted";
    const replies = repliesByParent.get(c.id) ?? [];
    const displayName = c.userDisplayName || userNames.get(c.user_id) || (isMine ? "You" : "User");
    const isReplying = replyingToId === c.id;

    return (
      <div key={c.id} className={depth > 0 ? "ml-6 mt-2 border-l-2 border-gray-200 pl-3 dark:border-gray-700" : ""}>
        <div className="flex items-start gap-2 rounded-xl bg-white p-3 shadow-sm ring-1 ring-gray-100 transition-shadow duration-150 hover:shadow-md dark:bg-gray-800 dark:ring-gray-700">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold uppercase text-primary dark:bg-primary/20">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400">
              <span className="font-medium text-gray-700 dark:text-gray-200">
                {displayName}
              </span>
              <span>
                {new Date(c.created_at).toLocaleString("en-NG", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </span>
              {c.edited_by_user && c.edited_at && (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] uppercase tracking-wide text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                  Edited
                </span>
              )}
              {isAdmin && c.status !== "visible" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide ${
                    isHidden
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                      : isDeleted
                      ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {c.status}
                </span>
              )}
            </div>
            <p className="whitespace-pre-wrap text-xs text-gray-800 dark:text-gray-100">
              {isDeleted ? (
                <span className="italic text-gray-500 dark:text-gray-400">
                  This comment has been removed.
                </span>
              ) : isHidden && !isAdmin ? (
                <span className="italic text-gray-500 dark:text-gray-400">
                  This comment is not visible.
                </span>
              ) : (
                c.body
              )}
            </p>
            {isAdmin && c.moderation_reason && (
              <p className="text-[11px] italic text-gray-500 dark:text-gray-400">
                Moderation note: {c.moderation_reason}
              </p>
            )}
            {c.status === "visible" && (
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                {currentUserId && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleLike(c.id);
                      }}
                      disabled={likingId === c.id}
                      className="flex items-center gap-1.5 font-medium transition-all duration-150 hover:scale-105 disabled:opacity-60 disabled:hover:scale-100"
                    >
                      <Heart
                        className={`h-4 w-4 transition-all duration-150 ${
                          c.isLiked 
                            ? "fill-red-600 stroke-red-600 text-red-600 dark:fill-red-400 dark:stroke-red-400 dark:text-red-400" 
                            : "fill-none stroke-gray-600 text-gray-600 dark:stroke-gray-400 dark:text-gray-400"
                        }`}
                        style={
                          c.isLiked
                            ? { fill: "#dc2626", stroke: "#dc2626", color: "#dc2626" }
                            : { fill: "none", stroke: "currentColor" }
                        }
                      />
                      <span className={c.isLiked ? "text-red-600 dark:text-red-400" : "text-gray-600 dark:text-gray-400"}>
                        {c.likeCount ?? 0}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyingToId(isReplying ? null : c.id)}
                      className="font-medium text-primary transition-colors duration-150 hover:underline"
                    >
                      {isReplying ? "Cancel" : "Reply"}
                    </button>
                  </>
                )}
                {isMine && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleEditComment(c)}
                      disabled={editingId === c.id || deletingId === c.id}
                      className="font-medium text-primary transition-colors hover:underline disabled:opacity-60"
                    >
                      {editingId === c.id ? "Saving…" : "Edit"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(c)}
                      disabled={editingId === c.id || deletingId === c.id}
                      className="font-medium text-red-600 transition-colors hover:underline disabled:opacity-60"
                    >
                      {deletingId === c.id ? "Deleting…" : "Delete"}
                    </button>
                  </>
                )}
              </div>
            )}
            {isReplying && currentUserId && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleReply(c.id);
                }}
                className="mt-2 space-y-2"
              >
                <textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  rows={2}
                  className="w-full resize-none rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                  placeholder="Write a reply…"
                  maxLength={500}
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingToId(null);
                      setReplyBody("");
                    }}
                    className="text-xs text-gray-600 transition-colors hover:text-gray-800 dark:text-gray-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!replyBody.trim() || isSubmitting}
                    className="btn btn-primary rounded-xl px-3 py-1 text-xs shadow-sm disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600 dark:disabled:bg-gray-700"
                  >
                    {isSubmitting ? "Posting…" : "Post reply"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
        {replies.length > 0 && (
          <div className="mt-2 space-y-2">
            {replies.map((reply) => renderComment(reply, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="card space-y-4 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="heading-subsection">
          Comments
        </h2>
        <p className="caption">
          Share quick takes on this market. Be respectful.
        </p>
      </div>

      <div className="max-h-80 space-y-3 overflow-y-auto rounded-xl bg-gray-50 p-4 scrollbar-thin scrollbar-thumb-gray-300 dark:bg-gray-900/50 dark:scrollbar-thumb-gray-700">
        {rootComments.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            No comments yet. Be the first to start the conversation.
          </p>
        ) : (
          rootComments.map((c) => renderComment(c))
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          className="w-full resize-none rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          placeholder={
            currentUserId
              ? "Add a quick comment or question about this market…"
              : "Log in to join the discussion."
          }
          disabled={!currentUserId || isSubmitting}
          maxLength={500}
        />
        <div className="flex items-center justify-between gap-2 caption">
          <span>
            {body.length}/500 characters
          </span>
          {inlineError && (
            <span className="text-red-600 dark:text-red-400">
              {inlineError}
            </span>
          )}
          <button
            type="submit"
            disabled={!canPost}
            className="btn btn-primary rounded-xl px-3 py-1.5 text-xs shadow-sm disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Posting…" : "Post comment"}
          </button>
        </div>
      </form>
    </section>
  );
}

