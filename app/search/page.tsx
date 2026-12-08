import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { CourseCard } from "@/components/student/CourseCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { fetchPublishedCourses } from "@/lib/lms";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 100);
  const results = await fetchPublishedCourses(q || undefined);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">Search</h1>
        {/* Plain GET form: works without JavaScript and on mobile, where the header search is hidden. */}
        <form action="/search" className="flex max-w-xl gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search by title, topic, or instructor…"
              className="rounded-button pl-9"
              aria-label="Search courses"
            />
          </div>
          <Button type="submit" className="rounded-button bg-indigo-500 hover:bg-indigo-400">
            Search
          </Button>
        </form>
        <p className="text-slate-600">
          {q ? (
            <>
              {results.length} {results.length === 1 ? "result" : "results"} for{" "}
              <span className="font-medium text-navy-900">&quot;{q}&quot;</span>
            </>
          ) : (
            "Showing every published course."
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
