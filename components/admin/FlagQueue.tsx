"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { FlaggedItem } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function SeverityBadge({ severity }: { severity: FlaggedItem["severity"] }) {
  if (severity === "high") {
    return <Badge className="rounded-badge bg-danger text-white hover:bg-danger">3+ reports</Badge>;
  }
  if (severity === "medium") {
    return (
      <Badge className="rounded-badge bg-warning text-navy-900 hover:bg-warning">2 reports</Badge>
    );
  }
  return (
    <Badge variant="secondary" className="rounded-badge">
      1 report
    </Badge>
  );
}

/** Reported discussion posts: hide the post, or dismiss the report. */
export function FlagQueue({ initial }: { initial: FlaggedItem[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(row: FlaggedItem, action: "dismiss" | "remove") {
    setBusy(`${row.id}:${action}`);
    setError(null);
    try {
      await nextApi.patch(`/api/lms/admin/flags/${row.id}`, { action });
      // Removing a post closes every open report on it.
      setRows((list) =>
        list.filter((x) => (action === "remove" ? x.postId !== row.postId : x.id !== row.id)),
      );
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not update the report."));
    } finally {
      setBusy(null);
    }
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
        Nothing reported. Learners can report discussion posts from any lesson.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
      <ul className="divide-y divide-slate-100">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-start">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <SeverityBadge severity={row.severity} />
                <span>
                  {row.courseTitle} › {row.lessonTitle}
                </span>
              </div>
              <blockquote className="border-l-2 border-slate-200 pl-3 text-sm text-slate-800">
                {row.excerpt}
              </blockquote>
              <p className="text-xs text-slate-500">
                Posted by {row.author} · reported by {row.reporter} on{" "}
                {formatDate(row.createdAt)}
                {row.reason ? ` · “${row.reason}”` : ""}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                size="sm"
                variant="outline"
                className="rounded-button border-danger text-danger hover:bg-red-50"
                type="button"
                disabled={busy !== null}
                onClick={() => void act(row, "remove")}
              >
                {busy === `${row.id}:remove` ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Remove post
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="rounded-button"
                type="button"
                disabled={busy !== null}
                onClick={() => void act(row, "dismiss")}
              >
                {busy === `${row.id}:dismiss` ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Dismiss
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
