"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { formatDate, initials } from "@/lib/format";
import type { ReviewsPayload } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <div className="flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={cn(
            className ?? "h-4 w-4",
            i < Math.round(value) ? "fill-amber-400 text-amber-400" : "text-slate-200",
          )}
        />
      ))}
    </div>
  );
}

function ReviewForm({
  slug,
  existing,
  onSaved,
}: {
  slug: string;
  existing?: { rating: number; title: string; body: string };
  onSaved: () => void;
}) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [title, setTitle] = useState(existing?.title ?? "");
  const [body, setBody] = useState(existing?.body ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) {
      setError("Choose a star rating first.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await nextApi.post(`/api/lms/courses/${slug}/reviews`, { rating, title, body });
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not save your review."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="rounded-card border-indigo-100 bg-indigo-50/40 shadow-sm">
      <CardContent className="p-6">
        <form onSubmit={submit} className="space-y-4">
          <p className="font-jakarta font-semibold text-navy-900">
            {existing ? "Update your review" : "Rate this course"}
          </p>
          <div className="flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setRating(n)}
                className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
              >
                <Star
                  className={cn(
                    "h-7 w-7 transition-colors",
                    n <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300",
                  )}
                />
              </button>
            ))}
          </div>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="Headline (optional)"
            className="rounded-button bg-white"
            aria-label="Review headline"
          />
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="What worked well? What could be better? (optional)"
            className="rounded-card bg-white"
            aria-label="Review"
          />
          {error ? <p className="text-sm text-danger">{error}</p> : null}
          <Button
            type="submit"
            disabled={saving}
            className="rounded-button bg-indigo-500 hover:bg-indigo-400"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {existing ? "Update review" : "Post review"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function CourseReviewsPanel({
  slug,
  onChanged,
}: {
  slug: string;
  /** Called after the viewer posts or edits a review (e.g. to refresh the rating). */
  onChanged?: () => void;
}) {
  const [data, setData] = useState<ReviewsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await nextApi.get<ReviewsPayload>(`/api/lms/courses/${slug}/reviews`);
      setData(res.data);
      setError(null);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load reviews."));
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <p className="text-sm text-danger">{error}</p>;
  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 rounded-card" />
        <Skeleton className="h-24 rounded-card" />
      </div>
    );
  }

  const mine = data.reviews.find((r) => r.isMine);

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <Card className="h-fit rounded-card border-slate-200 shadow-sm">
        <CardContent className="space-y-4 p-6">
          <div className="flex items-end gap-2">
            <span className="font-jakarta text-4xl font-bold text-navy-900">
              {data.count ? data.average.toFixed(1) : "–"}
            </span>
            <span className="pb-1 text-sm text-slate-600">out of 5</span>
          </div>
          <Stars value={data.average} className="h-5 w-5" />
          <p className="text-xs text-slate-500">
            {data.count} {data.count === 1 ? "review" : "reviews"} from enrolled learners
          </p>
          <Separator />
          <div className="space-y-3">
            {data.buckets.map((row) => (
              <div key={row.stars} className="flex items-center gap-3 text-xs">
                <span className="w-8 text-slate-600">{row.stars}★</span>
                <Progress value={row.pct} className="h-2 flex-1 bg-slate-100" />
                <span className="w-8 text-right text-slate-500">{row.pct}%</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {data.canReview ? (
          <ReviewForm
            key={mine?.id ?? "new"}
            slug={slug}
            existing={mine}
            onSaved={() => {
              void load();
              onChanged?.();
            }}
          />
        ) : null}
        {data.reviews.length === 0 ? (
          <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
            No reviews yet.{" "}
            {data.canReview ? "Be the first to share your experience." : "Enroll to leave the first one."}
          </p>
        ) : (
          data.reviews.map((r) => (
            <Card key={r.id} className="rounded-card border-slate-200 shadow-sm">
              <CardContent className="space-y-3 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                      {initials(r.author)}
                    </div>
                    <div>
                      <p className="font-medium text-navy-900">
                        {r.author}
                        {r.isMine ? <span className="ml-2 text-xs text-indigo-600">You</span> : null}
                      </p>
                      <p className="text-xs text-slate-500">{formatDate(r.createdAt)}</p>
                    </div>
                  </div>
                  <Stars value={r.rating} />
                </div>
                {r.title ? (
                  <h4 className="font-jakarta font-semibold text-navy-900">{r.title}</h4>
                ) : null}
                {r.body ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                    {r.body}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
