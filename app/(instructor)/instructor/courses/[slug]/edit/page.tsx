import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { CourseForm } from "@/components/instructor/CourseForm";
import { LoadError } from "@/components/shared/LoadError";
import { DeleteCourseButton } from "@/components/instructor/DeleteCourseButton";
import { LessonManager } from "@/components/instructor/LessonManager";
import { QuizBuilder } from "@/components/instructor/QuizBuilder";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getSessionUser } from "@/lib/get-session-user";
import {
  fetchInstructorCourseBySlug,
  fetchInstructorLessons,
  fetchInstructorQuizzes,
} from "@/lib/lms";

export const metadata: Metadata = { title: "Edit course" };

export default async function InstructorEditCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ created?: string; tab?: string }>;
}) {
  const [{ slug }, query, user] = await Promise.all([params, searchParams, getSessionUser()]);
  if (!user) redirect("/login");
  const [courseResult, lessons, quizzes] = await Promise.all([
    fetchInstructorCourseBySlug(slug),
    fetchInstructorLessons(slug),
    fetchInstructorQuizzes(slug),
  ]);
  if (courseResult.status === 404) notFound();
  const course = courseResult.data;
  if (!course || !lessons || !quizzes) return <LoadError what="this course" />;

  const isAdmin = user.role === "admin";
  const justCreated = query.created === "1";
  const tab = ["details", "lessons", "quizzes"].includes(query.tab ?? "")
    ? query.tab!
    : justCreated
      ? "lessons"
      : "details";
  const backHref = isAdmin ? "/admin/courses" : "/instructor/courses";

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
              {course.title}
            </h1>
            <Badge
              variant="secondary"
              className={
                course.status === "published"
                  ? "rounded-badge bg-emerald-50 capitalize text-emerald-800"
                  : "rounded-badge bg-amber-50 capitalize text-amber-900"
              }
            >
              {course.status}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {course.enrollmentCount.toLocaleString()} enrolled
            {isAdmin && course.instructor.id !== user.id
              ? ` · by ${course.instructor.name}`
              : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="rounded-button">
            <Link href={`/courses/${course.slug}`} target="_blank">
              Preview
              <ExternalLink className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="rounded-button">
            <Link href={backHref}>Back to list</Link>
          </Button>
        </div>
      </div>

      {justCreated ? (
        <p
          role="status"
          className="rounded-card border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          Course created as a draft. Add your first lesson, then publish it from the
          Details tab.
        </p>
      ) : null}

      <Tabs defaultValue={tab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="lessons">Lessons ({lessons.length})</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes ({quizzes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-8">
          <CourseForm mode="edit" course={course} />
          <Card className="rounded-card border-red-100 shadow-sm">
            <CardHeader>
              <CardTitle className="font-jakarta text-base text-red-800">Danger zone</CardTitle>
            </CardHeader>
            <CardContent>
              <DeleteCourseButton
                slug={course.slug}
                title={course.title}
                enrollmentCount={course.enrollmentCount}
                isAdmin={isAdmin}
                redirectTo={backHref}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="lessons">
          <LessonManager
            courseSlug={course.slug}
            courseStatus={course.status}
            initialLessons={lessons}
          />
        </TabsContent>

        <TabsContent value="quizzes">
          <QuizBuilder courseSlug={course.slug} initialQuizzes={quizzes} lessons={lessons} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
