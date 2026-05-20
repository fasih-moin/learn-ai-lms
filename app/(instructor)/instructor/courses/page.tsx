import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchInstructorCourses } from "@/lib/instructor-courses-data";

export default async function InstructorCoursesPage() {
  const courses = await fetchInstructorCourses();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
            My courses
          </h1>
          <p className="mt-2 text-slate-600">
            Manage drafts, publishing, and enrollments for your programs.
          </p>
        </div>
        <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
          <Link href="/instructor/courses/create">Create course</Link>
        </Button>
      </div>
      {courses.length === 0 ? (
        <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
          No courses yet.{" "}
          <Link href="/instructor/courses/create" className="font-medium text-indigo-600 hover:underline">
            Create your first course
          </Link>
          .
        </p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <Card key={c.id} className="overflow-hidden rounded-card border-slate-200 shadow-sm">
              <div className="relative aspect-[16/9] bg-slate-100">
                {c.thumbnail ? (
                  <Image src={c.thumbnail} alt="" fill className="object-cover" sizes="400px" />
                ) : null}
                <Badge
                  className="absolute right-3 top-3 rounded-badge bg-white/95 text-navy-900 capitalize"
                  variant="secondary"
                >
                  {c.status}
                </Badge>
              </div>
              <CardHeader>
                <CardTitle className="font-jakarta text-lg leading-snug">{c.title}</CardTitle>
                <CardDescription>
                  {c.enrollmentCount.toLocaleString()} learners · {c.category}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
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
