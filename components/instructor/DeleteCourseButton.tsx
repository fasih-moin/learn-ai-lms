"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { Button } from "@/components/ui/button";

export function DeleteCourseButton({
  slug,
  title,
  enrollmentCount,
  isAdmin,
  redirectTo,
}: {
  slug: string;
  title: string;
  enrollmentCount: number;
  isAdmin: boolean;
  redirectTo: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = enrollmentCount > 0 && !isAdmin;

  async function remove() {
    const warning =
      enrollmentCount > 0
        ? `Delete "${title}"? ${enrollmentCount} enrolled learner(s) lose access, progress and certificates. This cannot be undone.`
        : `Delete "${title}"? This cannot be undone.`;
    if (!window.confirm(warning)) return;
    setBusy(true);
    setError(null);
    try {
      await nextApi.delete(`/api/lms/instructor/courses/${encodeURIComponent(slug)}`);
      router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not delete the course."));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        className="rounded-button border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
        disabled={busy || blocked}
        onClick={() => void remove()}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        Delete course
      </Button>
      {blocked ? (
        <p className="text-xs text-slate-500">
          Learners are enrolled, so only an admin can delete this course. Set it to
          draft to hide it from the catalog.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}
