"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { MOCK_COURSES } from "@/lib/mock-courses";
import { CourseCard } from "@/components/student/CourseCard";
import { Card, CardContent } from "@/components/ui/card";

export function SearchResults() {
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return MOCK_COURSES;
    return MOCK_COURSES.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.instructor.name.toLowerCase().includes(q),
    );
  }, [q]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Search
        </h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-slate-600">
          <Search className="h-4 w-4 text-indigo-500" />
          {q ? (
            <>
              Results for{" "}
              <span className="font-medium text-navy-900">&quot;{q}&quot;</span>{" "}
              <span className="text-slate-500">({results.length})</span>
            </>
          ) : (
            "Enter a query in the header search, or browse all courses below."
          )}
        </p>
      </div>

      {results.length === 0 ? (
        <Card className="rounded-card border-dashed border-slate-200">
          <CardContent className="p-12 text-center text-sm text-slate-600">
            No courses matched. Try a different keyword or{" "}
            <Link href="/courses" className="font-medium text-indigo-600 hover:underline">
              open the full catalog
            </Link>
            .
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      )}
    </div>
  );
}
