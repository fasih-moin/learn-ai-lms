import type { Metadata } from "next";
import Link from "next/link";
import { CourseThumbnail } from "@/components/shared/CourseThumbnail";
import { LoadError } from "@/components/shared/LoadError";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/format";
import { fetchInstructorCourses } from "@/lib/lms";

export const metadata: Metadata = { title: "Courses" };

export default async function AdminCoursesPage() {
  // Admins get every course, drafts included, from the instructor endpoint.
  const courses = await fetchInstructorCourses();
  if (!courses) return <LoadError what="the course list" />;
  const drafts = courses.filter((c) => c.status === "draft").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">Courses</h1>
        <p className="mt-2 text-slate-600">
          {courses.length} {courses.length === 1 ? "course" : "courses"}, {drafts} in draft.
          Admins can edit or delete any course.
        </p>
      </div>
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardContent className="overflow-x-auto p-0 sm:p-6">
          {courses.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-600">No courses yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[72px]">
                    <span className="sr-only">Cover</span>
                  </TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Instructor</TableHead>
                  <TableHead className="text-right">Learners</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {courses.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="relative h-10 w-16 overflow-hidden rounded bg-slate-100">
                        <CourseThumbnail src={c.thumbnail} sizes="64px" />
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-navy-900">{c.title}</TableCell>
                    <TableCell>{c.instructor.name}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {c.enrollmentCount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={
                          c.status === "published"
                            ? "rounded-badge bg-emerald-50 capitalize text-emerald-800"
                            : "rounded-badge bg-amber-50 capitalize text-amber-900"
                        }
                      >
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-slate-600">
                      {c.createdAt ? formatDate(c.createdAt) : "—"}
                    </TableCell>
                    <TableCell className="space-x-2 whitespace-nowrap text-right">
                      <Button asChild size="sm" variant="outline" className="rounded-button">
                        <Link href={`/courses/${c.slug}`}>Open</Link>
                      </Button>
                      <Button asChild size="sm" variant="outline" className="rounded-button">
                        <Link href={`/instructor/courses/${c.slug}/edit`}>Edit</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
