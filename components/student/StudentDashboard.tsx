"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, ListChecks, Sparkles } from "lucide-react";
import { nextApi } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import type { Enrollment } from "@/lib/types";
import { MOCK_COURSES } from "@/lib/mock-courses";
import { MOCK_QUIZZES } from "@/lib/mock-quizzes";
import { CourseCard } from "@/components/student/CourseCard";
import { ProgressBar } from "@/components/student/ProgressBar";
import { QuizCard } from "@/components/shared/QuizCard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const recommended = MOCK_COURSES.slice(2, 5);

const deadlines = [
  { title: "ML Foundations — Module quiz", due: "May 18" },
  { title: "Capstone draft review", due: "May 22" },
  { title: "Live lab: retrieval systems", due: "May 26" },
];

export function StudentDashboard() {
  const { user, hydrated } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(true);
  const [topics, setTopics] = useState<string[] | null>(null);
  const [topicsLoading, setTopicsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await nextApi.get<{ enrollments: Enrollment[] }>(
          "/api/enrollments",
        );
        if (!cancelled) setEnrollments(data.enrollments ?? []);
      } catch {
        if (!cancelled && user) {
          setEnrollments(
            MOCK_COURSES.slice(0, 2).map((course, i) => ({
              id: `enr-fallback-${i}`,
              student: user,
              course,
              progress: i === 0 ? 42 : 78,
              enrolledAt: new Date().toISOString(),
              completedAt: null,
            })),
          );
        }
      } finally {
        if (!cancelled) setEnrollmentsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!hydrated || !user) return;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await nextApi.post<{ recommendations: string[] }>(
          "/api/ai/recommend",
          {
            interests: ["Generative AI", "Product sense"],
            enrolledCourseIds: enrollments.map((e) => e.course.id),
          },
        );
        if (!cancelled) setTopics(data.recommendations);
      } catch {
        if (!cancelled) setTopics(["RAG systems", "Evals for LLMs", "AI UX patterns"]);
      } finally {
        if (!cancelled) setTopicsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated, user, enrollments]);

  if (!hydrated || !user) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-card" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <p className="mt-2 text-slate-600">
          Pick up where you left off and keep your weekly goals on track.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Active courses", value: String(enrollments.length) },
          { label: "Hours this week", value: "6.5" },
          { label: "Avg. quiz score", value: "88%" },
          {
            label: "Completed",
            value: String(enrollments.filter((e) => e.completedAt).length),
          },
        ].map((m) => (
          <Card key={m.label} className="rounded-card border-slate-200 shadow-sm">
            <CardContent className="min-h-[100px] p-6">
              <p className="text-sm font-medium text-slate-600">{m.label}</p>
              <p className="mt-3 font-jakarta text-3xl font-bold text-navy-900">
                {m.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <section>
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="font-jakarta text-xl font-semibold text-navy-900">
                Continue learning
              </h2>
              <Link
                href="/courses"
                className="text-sm font-medium text-indigo-600 hover:underline"
              >
                View catalog
              </Link>
            </div>
            {enrollmentsLoading ? (
              <div className="grid gap-6 md:grid-cols-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-36 rounded-card" />
                ))}
              </div>
            ) : enrollments.length === 0 ? (
              <p className="text-sm text-slate-600">
                You are not enrolled in any courses yet.{" "}
                <Link href="/courses" className="font-medium text-indigo-600 hover:underline">
                  Browse the catalog
                </Link>
                .
              </p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {enrollments.map((enrollment) => (
                  <Card
                    key={enrollment.id}
                    className="overflow-hidden rounded-card border-slate-200 shadow-sm"
                  >
                    <CardContent className="space-y-4 p-6">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                            In progress
                          </p>
                          <h3 className="mt-1 font-jakarta text-lg font-semibold text-navy-900">
                            <Link
                              href={`/courses/${enrollment.course.slug}`}
                              className="hover:text-indigo-600"
                            >
                              {enrollment.course.title}
                            </Link>
                          </h3>
                        </div>
                      </div>
                      <ProgressBar value={enrollment.progress} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-500" />
              <h2 className="font-jakarta text-xl font-semibold text-navy-900">
                AI recommendations
              </h2>
            </div>
            {topicsLoading ? (
              <div className="grid gap-4 sm:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-card" />
                ))}
              </div>
            ) : (
              <div className="mb-6 flex flex-wrap gap-2">
                {(topics ?? []).map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {recommended.map((course) => (
                <div key={course.id} className="relative">
                  <Badge className="absolute left-3 top-3 z-10 rounded-badge bg-indigo-500 text-[10px] uppercase tracking-wide text-white hover:bg-indigo-500">
                    Recommended for you
                  </Badge>
                  <CourseCard course={course} />
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-4 flex items-center gap-2">
              <ListChecks className="h-5 w-5 text-indigo-500" />
              <h2 className="font-jakarta text-xl font-semibold text-navy-900">
                Practice quizzes
              </h2>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {Object.values(MOCK_QUIZZES).map((quiz) => (
                <QuizCard key={quiz.id} quiz={quiz} />
              ))}
            </div>
          </section>
        </div>

        <aside className="lg:col-span-1">
          <Card className="sticky top-28 rounded-card border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-jakarta text-lg">
                <CalendarClock className="h-5 w-5 text-indigo-500" />
                Upcoming deadlines
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {deadlines.map((d) => (
                <div
                  key={d.title}
                  className="rounded-button border border-slate-100 bg-slate-50/80 p-4"
                >
                  <p className="text-sm font-medium text-navy-900">{d.title}</p>
                  <p className="mt-1 text-xs text-slate-500">Due {d.due}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
