"use client";

import { Star } from "lucide-react";
import type { Course } from "@/lib/types";
import {
  getCourseReviews,
  REVIEW_STAR_BUCKETS,
} from "@/lib/mock-reviews";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function CourseReviewsPanel({ course }: { course: Course }) {
  const reviews = getCourseReviews(course.id);

  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardContent className="space-y-4 p-6">
            <div className="flex items-end gap-2">
              <span className="font-jakarta text-4xl font-bold text-navy-900">
                {course.rating.toFixed(1)}
              </span>
              <span className="pb-1 text-sm text-slate-600">out of 5</span>
            </div>
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={`agg-${i}`}
                  className={`h-5 w-5 ${
                    i < Math.round(course.rating)
                      ? "fill-amber-400 text-amber-400"
                      : "text-slate-200"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500">
              Based on demo learner feedback — API will aggregate real ratings.
            </p>
            <Separator />
            <div className="space-y-3">
              {REVIEW_STAR_BUCKETS.map((row) => (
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
          {reviews.map((r) => (
            <Card key={r.id} className="rounded-card border-slate-200 shadow-sm">
              <CardContent className="space-y-3 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">
                      {r.author
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-medium text-navy-900">{r.author}</p>
                      <p className="text-xs text-slate-500">{r.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={`${r.id}-star-${i}`}
                        className={`h-4 w-4 ${
                          i < r.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <h4 className="font-jakarta font-semibold text-navy-900">{r.title}</h4>
                <p className="text-sm leading-relaxed text-slate-700">{r.body}</p>
                <p className="text-xs text-slate-500">
                  {r.helpful} learners found this helpful
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
