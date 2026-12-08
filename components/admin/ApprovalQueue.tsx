"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { InstructorApplication } from "@/lib/types";
import { Button } from "@/components/ui/button";

/** Pending instructor applications. Approving promotes the applicant. */
export function ApprovalQueue({ initial }: { initial: InstructorApplication[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(row: InstructorApplication, status: "approved" | "rejected") {
    if (
      status === "rejected" &&
      !window.confirm(`Reject ${row.name}'s application? They are notified.`)
    ) {
      return;
    }
    setBusy(`${row.id}:${status}`);
    setError(null);
    try {
      await nextApi.patch(`/api/lms/admin/instructor-applications/${row.id}`, { status });
      setRows((list) => list.filter((x) => x.id !== row.id));
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not update the application."));
    } finally {
      setBusy(null);
    }
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
        No pending instructor applications.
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
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-medium text-navy-900">
                {row.name}{" "}
                <span className="font-normal text-slate-500">· {row.email}</span>
              </p>
              <p className="text-sm text-slate-700">
                <span className="font-medium">Expertise:</span> {row.expertise}
              </p>
              {row.motivation ? (
                <p className="whitespace-pre-line text-sm text-slate-600">{row.motivation}</p>
              ) : null}
              <p className="text-xs text-slate-500">Applied {formatDate(row.appliedAt)}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                size="sm"
                className="rounded-button bg-success text-white hover:bg-success/90"
                type="button"
                disabled={busy !== null}
                onClick={() => void decide(row, "approved")}
              >
                {busy === `${row.id}:approved` ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="rounded-button border-danger text-danger hover:bg-red-50"
                type="button"
                disabled={busy !== null}
                onClick={() => void decide(row, "rejected")}
              >
                {busy === `${row.id}:rejected` ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Reject
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
