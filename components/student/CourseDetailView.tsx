"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ListChecks,
  Loader2,
  Lock,
  Pencil,
  Play,
  Star,
  User,
  Users,
} from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { formatDuration, initials } from "@/lib/format";
import type { Course, UserRole } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CourseThumbnail } from "@/components/shared/CourseThumbnail";
import { CourseReviewsPanel } from "@/components/student/CourseReviewsPanel";
import { ProgressBar } from "@/components/student/ProgressBar";

export function CourseDetailView({
  course,
  viewerRole,
}: {
  course: Course;
  /** null when signed out. */
  viewerRole: UserRole | null;
}) {
  const router = useRouter();
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const enrolled = Boolean(course.isEnrolled);
  const isDraft = course.status !== "published";
  const isStaff = viewerRole === "instructor" || viewerRole === "admin";
  const lessons = course.lessons;
  const nextLesson = lessons.find((l) => !l.isCompleted && !l.isLocked) ?? lessons[0];
  const learnHref = nextLesson ? `/courses/${course.slug}/learn/${nextLesson.id}` : null;
  const previewHref = lessons[0] ? `/courses/${course.slug}/learn/${lessons[0].id}` : null;
  const quizzes = course.quizzes ?? [];
  const outcomes = course.learningOutcomes ?? [];

  async function handleEnroll() {
    setEnrolling(true);
    setEnrollError(null);
    try {
      await nextApi.post("/api/lms/enrollments", { courseSlug: course.slug });
      router.refresh();
    } catch (err) {
      setEnrollError(apiErrorMessage(err, "Could not enroll. Please try again."));
    } finally {
      setEnrolling(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <Breadcrumbs items={[{ label: "Courses", href: "/courses" }, { label: course.title }]} />

      {isDraft ? (
        <p className="mt-4 rounded-card border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This course is a draft. Only you and admins can see this page until it is published.
        </p>
      ) : null}

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-8">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="rounded-badge">
                {course.category}
              </Badge>
              <Badge variant="secondary" className="rounded-badge">
                {course.level}
              </Badge>
              {course.isFree ? (
                <Badge className="rounded-badge bg-success text-white hover:bg-success">Free</Badge>
              ) : null}
            </div>
            <h1 className="mt-4 font-jakarta text-3xl font-bold text-navy-900 sm:text-4xl">
              {course.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1.5">
                <User className="h-4 w-4" />
                {course.instructor.name}
              </span>
              <span className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {course.rating > 0
                  ? `${course.rating.toFixed(1)} (${course.reviewCount ?? 0} reviews)`
                  : "No ratings yet"}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {formatDuration(course.duration)} · {lessons.length} lessons
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {course.enrollmentCount.toLocaleString("en-US")} enrolled
              </span>
            </div>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-card bg-slate-100 p-1">
              <TabsTrigger value="overview" className="rounded-button">
                Overview
              </TabsTrigger>
              <TabsTrigger value="curriculum" className="rounded-button">
                Curriculum
              </TabsTrigger>
              <TabsTrigger value="instructor" className="rounded-button">
                Instructor
              </TabsTrigger>
              <TabsTrigger value="reviews" className="rounded-button">
                Reviews
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-6 space-y-8">
              <p className="whitespace-pre-line leading-relaxed text-slate-700">
                {course.description}
              </p>
              {outcomes.length > 0 ? (
                <div>
                  <h2 className="font-jakarta text-lg font-semibold text-navy-900">
                    What you&apos;ll learn
                  </h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {outcomes.map((item) => (
                      <li key={item} className="flex gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {quizzes.length > 0 ? (
                <div>
                  <h2 className="font-jakarta text-lg font-semibold text-navy-900">Quizzes</h2>
                  <ul className="mt-4 space-y-2">
                    {quizzes.map((quiz) => (
                      <li
                        key={quiz.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-slate-200 bg-white px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <ListChecks className="h-5 w-5 text-indigo-500" />
                          <div>
                            <p className="font-medium text-navy-900">{quiz.title}</p>
                            <p className="text-xs text-slate-500">
                              {quiz.questionCount} questions · {Math.ceil(quiz.timeLimit / 60)} min
                              {quiz.bestScore != null ? ` · Best score ${quiz.bestScore}%` : ""}
                            </p>
                          </div>
                        </div>
                        {enrolled || isStaff ? (
                          <Button asChild size="sm" variant="outline" className="rounded-button">
                            <Link href={`/quiz/${quiz.id}`}>
                              {quiz.bestScore != null ? "Retake" : "Start"}
                            </Link>
                          </Button>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Lock className="h-3.5 w-3.5" />
                            Enroll to take
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </TabsContent>

            <TabsContent value="curriculum" className="mt-6">
              {lessons.length === 0 ? (
                <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                  Lessons have not been added yet.
                </p>
              ) : (
                <ol className="space-y-2">
                  {lessons.map((lesson, idx) => {
                    const open = !lesson.isLocked;
                    const row = (
                      <>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-600">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-navy-900">{lesson.title}</p>
                          <p className="text-xs capitalize text-slate-500">
                            {lesson.type} · {lesson.duration} min
                            {lesson.isPreview && !enrolled && !isStaff ? " · Free preview" : ""}
                          </p>
                        </div>
                        {lesson.isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Completed" />
                        ) : open ? (
                          <Play className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden />
                        ) : (
                          <Lock className="h-4 w-4 shrink-0 text-slate-400" aria-label="Locked" />
                        )}
                      </>
                    );
                    const base =
                      "flex items-center gap-3 rounded-card border border-slate-200 bg-white px-4 py-3";
                    return (
                      <li key={lesson.id}>
                        {open ? (
                          <Link
                            href={`/courses/${course.slug}/learn/${lesson.id}`}
                            className={`${base} transition-colors hover:border-indigo-200 hover:bg-indigo-50/40`}
                          >
                            {row}
                          </Link>
                        ) : (
                          <div
                            className={`${base} opacity-70`}
                            title={
                              enrolled
                                ? "Complete the previous lesson to unlock"
                                : "Enroll to unlock this lesson"
                            }
                          >
                            {row}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </TabsContent>

            <TabsContent value="instructor" className="mt-6">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-jakarta text-lg font-semibold text-indigo-700">
                  {initials(course.instructor.name)}
                </div>
                <div className="space-y-2 text-sm text-slate-700">
                  <p className="font-jakarta text-lg font-semibold text-navy-900">
                    {course.instructor.name}
                  </p>
                  {course.instructor.headline ? (
                    <p className="text-slate-600">{course.instructor.headline}</p>
                  ) : null}
                  <p className="whitespace-pre-line leading-relaxed">
                    {course.instructor.bio || "This instructor has not added a bio yet."}
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="mt-6">
              <CourseReviewsPanel slug={course.slug} onChanged={() => router.refresh()} />
            </TabsContent>
          </Tabs>
        </div>

        <div className="h-fit space-y-4 lg:sticky lg:top-28">
          <Card className="overflow-hidden rounded-card border-slate-200 shadow-md">
            <div className="relative aspect-video w-full bg-slate-100">
              <CourseThumbnail src={course.thumbnail} alt="" sizes="320px" />
            </div>
            <CardContent className="space-y-4 p-6">
              <div className="flex items-baseline justify-between">
                <span className="font-jakarta text-2xl font-bold text-navy-900">
                  {course.isFree || course.price === 0 ? "Free" : `$${course.price}`}
                </span>
              </div>

              {enrolled ? (
                <>
                  <ProgressBar value={course.progress ?? 0} />
                  {learnHref ? (
                    <Button
                      className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
                      asChild
                    >
                      <Link href={learnHref}>
                        <Play className="h-4 w-4" />
                        {(course.progress ?? 0) >= 100
                          ? "Review course"
                          : (course.progress ?? 0) > 0
                            ? "Continue learning"
                            : "Start learning"}
                      </Link>
                    </Button>
                  ) : null}
                </>
              ) : isStaff ? (
                <>
                  {previewHref ? (
                    <Button
                      className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
                      asChild
                    >
                      <Link href={previewHref}>
                        <Play className="h-4 w-4" />
                        Preview as learner
                      </Link>
                    </Button>
                  ) : null}
                  {viewerRole === "instructor" || viewerRole === "admin" ? (
                    <Button variant="outline" className="w-full rounded-button" asChild>
                      <Link href={`/instructor/courses/${course.slug}/edit`}>
                        <Pencil className="h-4 w-4" />
                        Manage course
                      </Link>
                    </Button>
                  ) : null}
                </>
              ) : viewerRole === "student" ? (
                <Button
                  type="button"
                  className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
                  disabled={enrolling || isDraft}
                  onClick={() => void handleEnroll()}
                >
                  {enrolling ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Enrolling…
                    </>
                  ) : (
                    "Enroll now"
                  )}
                </Button>
              ) : (
                <Button className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400" asChild>
                  <Link href="/login">Log in to enroll</Link>
                </Button>
              )}

              {enrollError ? (
                <p className="text-center text-xs text-danger" role="alert">
                  {enrollError}
                </p>
              ) : null}

              {!enrolled && !isStaff && previewHref ? (
                <Button
                  variant="outline"
                  className="w-full rounded-button border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                  asChild
                >
                  <Link href={previewHref}>Preview first lesson</Link>
                </Button>
              ) : null}

              <Separator />
              <ul className="space-y-2 text-sm text-slate-600">
                <li className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  {lessons.length} lessons · {formatDuration(course.duration)}
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  AI summaries and study assistant
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  Certificate of completion
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
