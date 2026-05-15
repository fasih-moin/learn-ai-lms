"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Clock, ListChecks, Loader2, Play, Star, User } from "lucide-react";
import { nextApi } from "@/lib/api";
import type { Course } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { CourseReviewsPanel } from "@/components/student/CourseReviewsPanel";

const learnings = [
  "Design reliable prompts and eval harnesses for production assistants.",
  "Compare transformer families and when to prefer each architecture.",
  "Ship safely with logging, red-teaming, and rollback strategies.",
  "Measure learning outcomes with quizzes tied to lesson objectives.",
];

export function CourseDetailView({
  course,
  isEnrolled = false,
  canEnroll = false,
}: {
  course: Course;
  isEnrolled?: boolean;
  canEnroll?: boolean;
}) {
  const router = useRouter();
  const [enrolled, setEnrolled] = useState(isEnrolled);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  async function handleEnroll() {
    setEnrolling(true);
    setEnrollError(null);
    try {
      await nextApi.post("/api/enrollments", { courseSlug: course.slug });
      setEnrolled(true);
      router.refresh();
    } catch {
      setEnrollError("Could not enroll. Try again or log in as a student.");
    } finally {
      setEnrolling(false);
    }
  }

  const firstLessonId = course.lessons[0]?.id;
  const learnHref = firstLessonId
    ? `/courses/${course.slug}/learn/${firstLessonId}`
    : `/courses/${course.slug}`;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <Breadcrumbs
        items={[
          { label: "Courses", href: "/courses" },
          { label: course.title },
        ]}
      />

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-8">
          <div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="rounded-badge">
                {course.category}
              </Badge>
              {course.isFree ? (
                <Badge className="rounded-badge bg-success text-white hover:bg-success">
                  Free
                </Badge>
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
                {course.rating} rating
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {Math.round(course.duration / 60)} hours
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
              <p className="text-slate-700 leading-relaxed">{course.description}</p>
              <div>
                <h3 className="font-jakarta text-lg font-semibold text-navy-900">
                  What you&apos;ll learn
                </h3>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {learnings.map((item) => (
                    <li
                      key={item}
                      className="flex gap-2 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </TabsContent>
            <TabsContent value="curriculum" className="mt-6">
              <Accordion type="single" collapsible className="w-full space-y-2">
                {course.lessons.map((lesson, idx) => (
                  <AccordionItem
                    key={lesson.id}
                    value={lesson.id}
                    className="rounded-card border border-slate-200 px-4"
                  >
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex flex-1 items-center gap-3 text-left">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-600">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="font-medium text-navy-900">
                            {lesson.title}
                          </p>
                          <p className="text-xs font-normal text-slate-500">
                            {lesson.type} · {lesson.duration} min
                          </p>
                        </div>
                        {lesson.isCompleted ? (
                          <CheckCircle2 className="ml-auto h-4 w-4 text-success" />
                        ) : null}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-4 pl-11 text-sm text-slate-600">
                      {lesson.isLocked
                        ? "Complete prior lessons to unlock."
                        : (
                            <Link
                              href={`/courses/${course.slug}/learn/${lesson.id}`}
                              className="inline-flex items-center gap-2 font-medium text-indigo-600 hover:underline"
                            >
                              <Play className="h-4 w-4" />
                              Open lesson
                            </Link>
                          )}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </TabsContent>
            <TabsContent value="instructor" className="mt-6 text-sm text-slate-700">
              <p>
                <span className="font-semibold text-navy-900">
                  {course.instructor.name}
                </span>{" "}
                builds industry-focused programs with measurable outcomes and
                mentor-style feedback loops.
              </p>
            </TabsContent>
            <TabsContent value="reviews" className="mt-6">
              <CourseReviewsPanel course={course} />
            </TabsContent>
          </Tabs>
        </div>

        <div className="lg:sticky lg:top-28 h-fit space-y-4">
          <Card className="overflow-hidden rounded-card border-slate-200 shadow-md">
            <div className="relative aspect-video w-full bg-slate-100">
              <Image
                src={course.thumbnail}
                alt={course.title}
                fill
                className="object-cover"
                sizes="320px"
              />
            </div>
            <CardContent className="space-y-4 p-6">
              <div className="flex items-baseline justify-between">
                <span className="font-jakarta text-2xl font-bold text-navy-900">
                  {course.isFree ? "Free" : `$${course.price}`}
                </span>
                <span className="text-xs text-slate-500">
                  {course.enrollmentCount.toLocaleString()} enrolled
                </span>
              </div>
              {canEnroll && !enrolled ? (
                <Button
                  type="button"
                  className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
                  disabled={enrolling}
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
              ) : enrolled ? (
                <Button
                  className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
                  asChild
                >
                  <Link href={learnHref}>
                    <Play className="h-4 w-4" />
                    Continue learning
                  </Link>
                </Button>
              ) : (
                <Button
                  className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
                  asChild
                >
                  <Link href="/login">Log in to enroll</Link>
                </Button>
              )}
              {enrollError ? (
                <p className="text-center text-xs text-red-600">{enrollError}</p>
              ) : null}
              <Button
                variant="outline"
                className="w-full rounded-button border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                asChild
              >
                <Link href={learnHref}>Preview lessons</Link>
              </Button>
                <Link
                  href="/quiz/sample-check"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-button border border-slate-200 px-4 py-2 text-sm font-medium text-navy-900 hover:bg-slate-50"
                >
                  <ListChecks className="h-4 w-4" />
                  Practice quiz
                </Link>
              <Separator />
              <ul className="space-y-2 text-sm text-slate-600">
                <li className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  Full lifetime access
                </li>
                <li className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                  Downloadable resources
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
