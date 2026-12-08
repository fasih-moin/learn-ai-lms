"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ListChecks, PlayCircle, Sparkles } from "lucide-react";
import { nextApi } from "@/lib/api";
import type { StudentDashboardData, User } from "@/lib/types";
import { CourseCard } from "@/components/student/CourseCard";
import { ProgressBar } from "@/components/student/ProgressBar";
import { QuizCard } from "@/components/shared/QuizCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Optional AI topic chips; silently absent when AI is off or the call fails. */
function useAiTopics(data: StudentDashboardData): string[] {
  const [topics, setTopics] = useState<string[]>([]);
  const enrolled = data.enrollments.map((e) => e.course.title).join("|");
  const catalog = data.recommended.map((c) => `${c.title}::${c.category}`).join("|");

  useEffect(() => {
    if (!enrolled) return;
    let cancelled = false;
    nextApi
      .post<{ recommendations: string[] }>("/api/ai/recommend", {
        enrolled: enrolled.split("|"),
        catalog: catalog
          ? catalog.split("|").map((item) => {
              const [title, category] = item.split("::");
              return { title, category };
            })
          : [],
      })
      .then(({ data: res }) => {
        if (!cancelled) setTopics(res.recommendations ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enrolled, catalog]);

  return topics;
}

export function StudentDashboard({ user, data }: { user: User; data: StudentDashboardData }) {
  const { stats, enrollments, nextLessons, recommended, quizzes } = data;
  const topics = useAiTopics(data);
  const inProgress = enrollments.filter((e) => !e.completedAt);
  const completed = enrollments.filter((e) => e.completedAt);

  const metrics = [
    { label: "Active courses", value: String(stats.activeCourses) },
    { label: "Lessons this week", value: String(stats.lessonsThisWeek) },
    {
      label: "Avg. quiz score",
      value: stats.avgQuizScore == null ? "–" : `${stats.avgQuizScore}%`,
    },
    { label: "Certificates", value: String(stats.certificates) },
  ];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Welcome back, {user.name.split(" ")[0]}
        </h1>
        <p className="mt-2 text-slate-600">Pick up where you left off.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <Card key={m.label} className="rounded-card border-slate-200 shadow-sm">
            <CardContent className="p-6">
              <p className="text-sm font-medium text-slate-600">{m.label}</p>
              <p className="mt-3 font-jakarta text-3xl font-bold text-navy-900">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-10 lg:col-span-2">
          <section>
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="font-jakarta text-xl font-semibold text-navy-900">
                Continue learning
              </h2>
              <Link href="/courses" className="text-sm font-medium text-indigo-600 hover:underline">
                View catalog
              </Link>
            </div>
            {enrollments.length === 0 ? (
              <Card className="rounded-card border-dashed border-slate-200">
                <CardContent className="space-y-4 p-8 text-center">
                  <p className="text-sm text-slate-600">
                    You are not enrolled in any courses yet.
                  </p>
                  <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
                    <Link href="/courses">Browse the catalog</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {[...inProgress, ...completed].map((enrollment) => {
                  const done = Boolean(enrollment.completedAt);
                  const upNext = nextLessons.find(
                    (n) => n.courseSlug === enrollment.course.slug,
                  );
                  return (
                    <Card
                      key={enrollment.id}
                      className="rounded-card border-slate-200 shadow-sm"
                    >
                      <CardContent className="space-y-4 p-6">
                        <div>
                          <p
                            className={
                              done
                                ? "text-xs font-medium uppercase tracking-wide text-emerald-700"
                                : "text-xs font-medium uppercase tracking-wide text-indigo-600"
                            }
                          >
                            {done ? "Completed" : "In progress"}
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
                        <ProgressBar value={enrollment.progress} />
                        {upNext ? (
                          <Link
                            href={`/courses/${upNext.courseSlug}/learn/${upNext.lessonId}`}
                            className="flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline"
                          >
                            <PlayCircle className="h-4 w-4 shrink-0" />
                            <span className="truncate">Next: {upNext.lessonTitle}</span>
                            <ArrowRight className="h-4 w-4 shrink-0" />
                          </Link>
                        ) : done ? (
                          <Link
                            href="/certificates"
                            className="text-sm font-medium text-emerald-700 hover:underline"
                          >
                            View certificate
                          </Link>
                        ) : null}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {recommended.length > 0 ? (
            <section>
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-500" />
                <h2 className="font-jakarta text-xl font-semibold text-navy-900">
                  Recommended for you
                </h2>
              </div>
              {topics.length > 0 ? (
                <div className="mb-6 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">AI-suggested topics:</span>
                  {topics.map((t) => (
                    <Link
                      key={t}
                      href={`/search?q=${encodeURIComponent(t)}`}
                      className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              ) : null}
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {recommended.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6 lg:col-span-1">
          <Card className="rounded-card border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-jakarta text-lg">
                <ListChecks className="h-5 w-5 text-indigo-500" />
                Your quizzes
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {quizzes.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Quizzes from your enrolled courses will appear here.
                </p>
              ) : (
                quizzes.map((quiz) => <QuizCard key={quiz.id} quiz={quiz} />)
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
