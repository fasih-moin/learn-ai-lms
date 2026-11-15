"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CornerDownRight, Flag, Loader2, Send, Trash2 } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { initials, timeAgo } from "@/lib/format";
import type { DiscussionPost } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

function PostRow({
  post,
  isReply,
  flagged,
  onReply,
  onDelete,
  onFlag,
}: {
  post: DiscussionPost;
  isReply?: boolean;
  flagged: boolean;
  onReply?: () => void;
  onDelete: () => void;
  onFlag: () => void;
}) {
  return (
    <div className={cn("flex gap-3", isReply && "ml-10")}>
      <Avatar className="h-9 w-9 shrink-0 border border-slate-700">
        <AvatarFallback className="bg-indigo-600 text-xs text-white">
          {initials(post.author.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-sm font-semibold text-slate-100">
            {post.isMine ? "You" : post.author.name}
          </span>
          {post.isInstructor ? (
            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-300">
              Instructor
            </span>
          ) : null}
          <span className="text-xs text-slate-500" suppressHydrationWarning>
            {timeAgo(post.createdAt)}
          </span>
        </div>
        <p
          className={cn(
            "mt-1 whitespace-pre-line break-words text-sm leading-relaxed",
            post.isRemoved ? "italic text-slate-500" : "text-slate-300",
          )}
        >
          {post.body}
        </p>
        {!post.isRemoved ? (
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
            {onReply ? (
              <button type="button" onClick={onReply} className="flex items-center gap-1 hover:text-indigo-300">
                <CornerDownRight className="h-3.5 w-3.5" />
                Reply
              </button>
            ) : null}
            {!post.isMine ? (
              <button
                type="button"
                onClick={onFlag}
                disabled={flagged}
                className="flex items-center gap-1 hover:text-amber-300 disabled:text-amber-400"
              >
                <Flag className="h-3.5 w-3.5" />
                {flagged ? "Reported" : "Report"}
              </button>
            ) : null}
            {post.canDelete ? (
              <button type="button" onClick={onDelete} className="flex items-center gap-1 hover:text-red-400">
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function DiscussionThread({ lessonId }: { lessonId: string }) {
  const [posts, setPosts] = useState<DiscussionPost[] | null>(null);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<DiscussionPost | null>(null);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flagged, setFlagged] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      const { data } = await nextApi.get<{ posts: DiscussionPost[] }>(
        `/api/lms/lessons/${lessonId}/discussion`,
      );
      setPosts(data.posts);
    } catch (err) {
      setPosts([]);
      setError(apiErrorMessage(err, "Could not load the discussion."));
    }
  }, [lessonId]);

  useEffect(() => {
    void load();
  }, [load]);

  const threads = useMemo(() => {
    const all = posts ?? [];
    return all
      .filter((p) => !p.parentId)
      .map((root) => ({ root, replies: all.filter((p) => p.parentId === root.id) }));
  }, [posts]);

  async function submit() {
    const body = draft.trim();
    if (!body || posting) return;
    setPosting(true);
    setError(null);
    try {
      const { data } = await nextApi.post<{ post: DiscussionPost }>(
        `/api/lms/lessons/${lessonId}/discussion`,
        { body, parentId: replyTo?.id },
      );
      setPosts((prev) => [...(prev ?? []), data.post]);
      setDraft("");
      setReplyTo(null);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not post your message."));
    } finally {
      setPosting(false);
    }
  }

  async function remove(post: DiscussionPost) {
    if (!window.confirm("Delete this post?")) return;
    try {
      await nextApi.delete(`/api/lms/discussion/${post.id}`);
      await load();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not delete the post."));
    }
  }

  async function flag(post: DiscussionPost) {
    try {
      await nextApi.post(`/api/lms/discussion/${post.id}/flag`, {});
      setFlagged((prev) => new Set(prev).add(post.id));
    } catch (err) {
      setError(apiErrorMessage(err, "Could not report the post."));
    }
  }

  return (
    <div className="space-y-4">
      <div className="max-h-[min(480px,60vh)] space-y-5 overflow-y-auto rounded-card border border-slate-800 bg-navy-900/40 p-4">
        {posts === null ? (
          <p className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading discussion…
          </p>
        ) : threads.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            No questions yet. Start the conversation.
          </p>
        ) : (
          threads.map(({ root, replies }) => (
            <div key={root.id} className="space-y-4">
              <PostRow
                post={root}
                flagged={flagged.has(root.id)}
                onReply={() => setReplyTo(root)}
                onDelete={() => void remove(root)}
                onFlag={() => void flag(root)}
              />
              {replies.map((reply) => (
                <PostRow
                  key={reply.id}
                  post={reply}
                  isReply
                  flagged={flagged.has(reply.id)}
                  onDelete={() => void remove(reply)}
                  onFlag={() => void flag(reply)}
                />
              ))}
            </div>
          ))
        )}
      </div>

      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}

      <div className="space-y-2">
        {replyTo ? (
          <p className="flex items-center justify-between gap-2 rounded-button bg-navy-800 px-3 py-2 text-xs text-slate-300">
            <span className="truncate">
              Replying to {replyTo.isMine ? "your post" : replyTo.author.name}
            </span>
            <button type="button" onClick={() => setReplyTo(null)} className="text-indigo-300 hover:underline">
              Cancel
            </button>
          </p>
        ) : null}
        <div className="flex items-end gap-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={4000}
            rows={2}
            placeholder={replyTo ? "Write a reply…" : "Ask a question or share a takeaway…"}
            aria-label="Discussion message"
            className="min-h-[44px] rounded-card border-slate-700 bg-navy-900 text-slate-100 placeholder:text-slate-500"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void submit();
            }}
          />
          <Button
            type="button"
            onClick={() => void submit()}
            disabled={posting || !draft.trim()}
            className="rounded-button bg-indigo-500 hover:bg-indigo-400"
            aria-label="Post message"
          >
            {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
