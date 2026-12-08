import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { LoadError } from "@/components/shared/LoadError";
import { CourseThumbnail } from "@/components/shared/CourseThumbnail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDuration } from "@/lib/format";
import { fetchInstructorCourses } from "@/lib/lms";

export const metadata: Metadata = { title: "My courses" };

export default async function InstructorCoursesPage() {
  const courses = await fetchInstructorCourses();
  if (!courses) return <LoadError what="your courses" />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
            My courses
          </h1>
          <p className="mt-2 text-slate-600">
            Drafts are only visible to you. Publish a course to list it in the catalog.
          </p>
        </div>
        <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
          <Link href="/instructor/courses/create">Create course</Link>
        </Button>
      </div>
      {courses.length === 0 ? (
        <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
          No courses yet.{" "}
          <Link
            href="/instructor/courses/create"
            className="font-medium text-indigo-600 hover:underline"
          >
            Create your first course
          </Link>
          .
        </p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <Card key={c.id} className="flex flex-col overflow-hidden rounded-card border-slate-200 shadow-sm">
              <div className="relative aspect-[16/9] bg-slate-100">
                <CourseThumbnail src={c.thumbnail} sizes="(min-width: 1280px) 400px, 50vw" />
                <Badge
                  className="absolute right-3 top-3 rounded-badge bg-white/95 capitalize text-navy-900"
                  variant="secondary"
                >
                  {c.status}
                </Badge>
              </div>
              <CardHeader>
                <CardTitle className="font-jakarta text-lg leading-snug">{c.title}</CardTitle>
                <CardDescription className="flex flex-wrap items-center gap-x-2">
                  <span>
                    {c.enrollmentCount.toLocaleString()}{" "}
                    {c.enrollmentCount === 1 ? "learner" : "learners"}
                  </span>
                  <span aria-hidden>·</span>
                  <span>
                    {c.lessons.length} {c.lessons.length === 1 ? "lesson" : "lessons"},{" "}
                    {formatDuration(c.duration)}
                  </span>
                  {c.rating > 0 ? (
                    <>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
                        {c.rating.toFixed(1)}
                      </span>
                    </>
                  ) : null}
                </CardDescription>
              </CardHeader>
              <CardContent className="mt-auto flex gap-2">
                <Button asChild variant="outline" className="flex-1 rounded-button">
                  <Link href={`/courses/${c.slug}`}>Preview</Link>
                </Button>
                <Button asChild className="flex-1 rounded-button bg-indigo-500 hover:bg-indigo-400">
                  <Link href={`/instructor/courses/${c.slug}/edit`}>Edit</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
