"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Course } from "@/lib/types";
import { useCourses } from "@/hooks/useCourses";
import { CourseCard } from "@/components/student/CourseCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 6;

export function CourseCatalogView({ courses: source }: { courses: Course[] }) {
  const { courses, query, setQuery, filters, setFilters, levelOptions } =
    useCourses(source);
  const [page, setPage] = useState(1);

  const pages = Math.max(1, Math.ceil(courses.length / PAGE_SIZE));
  const pageClamped = Math.min(page, pages);
  const slice = useMemo(() => {
    const start = (pageClamped - 1) * PAGE_SIZE;
    return courses.slice(start, start + PAGE_SIZE);
  }, [courses, pageClamped]);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row lg:items-start">
      <aside className="w-full shrink-0 space-y-6 rounded-card border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-24 lg:max-w-xs">
        <div>
          <h2 className="font-jakarta text-sm font-semibold text-navy-900">
            Filters
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Narrow down courses that match your goals.
          </p>
        </div>
        <div className="space-y-3">
          <Label className="text-xs font-medium text-slate-700">Level</Label>
          <div className="space-y-2">
            {levelOptions.map((level) => (
              <label
                key={level}
                className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-indigo-500 focus:ring-indigo-500"
                  checked={filters.levels.includes(level)}
                  onChange={() => {
                    setFilters((f) => ({
                      ...f,
                      levels: f.levels.includes(level)
                        ? f.levels.filter((l) => l !== level)
                        : [...f.levels, level],
                    }));
                    setPage(1);
                  }}
                />
                {level}
              </label>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <Label className="text-xs font-medium text-slate-700">Rating</Label>
          <div className="space-y-2">
            {[
              { label: "4.5+ stars", value: 4.5 as number | null },
              { label: "4.0+ stars", value: 4 as number | null },
            ].map((opt) => (
              <label
                key={opt.label}
                className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-indigo-500 focus:ring-indigo-500"
                  checked={filters.minRating === opt.value}
                  onChange={() => {
                    setFilters((f) => ({
                      ...f,
                      minRating: f.minRating === opt.value ? null : opt.value,
                    }));
                    setPage(1);
                  }}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <Label className="text-xs font-medium text-slate-700">Duration</Label>
          <div className="space-y-2">
            {[
              { label: "Under 6 hours", value: 360 },
              { label: "Under 10 hours", value: 600 },
            ].map((opt) => (
              <label
                key={opt.label}
                className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-indigo-500 focus:ring-indigo-500"
                  checked={filters.maxDuration === opt.value}
                  onChange={() => {
                    setFilters((f) => ({
                      ...f,
                      maxDuration:
                        f.maxDuration === opt.value ? null : opt.value,
                    }));
                    setPage(1);
                  }}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full rounded-button"
          onClick={() => {
            setFilters({ levels: [], minRating: null, maxDuration: null });
            setPage(1);
          }}
        >
          Clear filters
        </Button>
      </aside>

      <div className="min-w-0 flex-1 space-y-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, topic, or skill…"
            className="rounded-button pl-10"
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {slice.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>

        {slice.length === 0 ? (
          <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-12 text-center text-sm text-slate-600">
            No courses match your filters. Try clearing filters or broadening
            your search.
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-center gap-2 pt-4">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Button
              key={p}
              type="button"
              size="sm"
              variant={p === pageClamped ? "default" : "outline"}
              className={cn(
                "min-w-9 rounded-button",
                p === pageClamped && "bg-indigo-500 hover:bg-indigo-400",
              )}
              onClick={() => setPage(p)}
            >
              {p}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
