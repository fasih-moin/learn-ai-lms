"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquare,
  Sparkles,
  StickyNote,
  Subtitles,
} from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import type { Course, Lesson } from "@/lib/types";
import { VideoPlayer } from "@/components/shared/VideoPlayer";
import { DiscussionThread } from "@/components/shared/DiscussionThread";
import { Markdown } from "@/components/shared/Markdown";
import { AISummaryCard } from "@/components/ai/AISummaryCard";
import { AIChatbot } from "@/components/ai/AIChatbot";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TAB_TRIGGER =
  "rounded-button text-slate-300 data-[state=active]:bg-indigo-500 data-[state=active]:text-white";

function Notes({ lessonId }: { lessonId: string }) {
  const [body, setBody] = useState("");
  const [state, setState] = useState<"loading" | "idle" | "dirty" | "saving" | "saved" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    nextApi
      .get<{ body: string }>(`/api/lms/lessons/${lessonId}/note`)
      .then(({ data }) => {
        if (cancelled) return;
        setBody(data.body);
        setState("idle");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(apiErrorMessage(err, "Could not load your notes."));
        setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [lessonId]);

  async function save() {
    setState("saving");
    setError(null);
    try {
      await nextApi.put(`/api/lms/lessons/${lessonId}/note`, { body });
      setState("saved");
    } catch (err) {
      setError(apiErrorMessage(err, "Could not save your notes."));
      setState("error");
    }
  }

  return (
    <div className="rounded-card border border-slate-800 bg-navy-800/60 p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-200">Private notes</p>
        <span className="text-xs text-slate-400" role="status">
          {state === "saved"
            ? "Saved"
            : state === "dirty"
              ? "Unsaved changes"
              : state === "saving"
                ? "Saving…"
                : "Only you can see these"}
        </span>
      </div>
      <Textarea
        value={body}
        disabled={state === "loading"}
        maxLength={10000}
        onChange={(e) => {
          setBody(e.target.value);
          setState("dirty");
        }}
        placeholder="Capture takeaways, questions, or links to resources…"
        aria-label="Private notes"
        className="min-h-[200px] rounded-card border-slate-700 bg-navy-900 text-slate-100 placeholder:text-slate-500"
      />
      {error ? (
        <p className="mt-2 text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex justify-end">
        <Button
          type="button"
          disabled={state !== "dirty" && state !== "error"}
          className="rounded-button bg-indigo-500 hover:bg-indigo-400"
          onClick={() => void save()}
        >
          {state === "saving" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Save notes
        </Button>
      </div>
    </div>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-card border border-slate-800 bg-navy-800/60 p-6 text-sm text-slate-300">
      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
      <div>{children}</div>
    </div>
  );
}

export function LessonWorkspace({
  course,
  lesson,
  isSignedIn,
  canParticipate,
}: {
  course: Course;
  lesson: Lesson;
  isSignedIn: boolean;
  /** Enrolled learner, or staff who manage the course: notes + discussion. */
  canParticipate: boolean;
}) {
  const router = useRouter();
  const [courseState, setCourseState] = useState(course);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  // Server data wins after navigation / refresh.
  useEffect(() => setCourseState(course), [course]);

  const lessons = courseState.lessons;
  const index = lessons.findIndex((l) => l.id === lesson.id);
  const activeLesson = lessons[index] ?? lesson;
  const next = index >= 0 ? lessons[index + 1] : undefined;
  const enrolled = Boolean(courseState.isEnrolled);
  const courseDone = enrolled && lessons.every((l) => l.isCompleted);
  const hasAccess = !activeLesson.isLocked;
  const content = activeLesson.content ?? "";
  const lessonHref = (id: string) => `/courses/${course.slug}/learn/${id}`;

  async function markComplete() {
    if (activeLesson.isCompleted || activeLesson.isLocked) return;
    setCompleting(true);
    setCompleteError(null);
    try {
      const { data } = await nextApi.post<{ course: Course }>(
        `/api/lms/courses/${course.slug}/lessons/${lesson.id}/complete`,
        {},
      );
      setCourseState(data.course);
      router.refresh();
    } catch (err) {
      setCompleteError(apiErrorMessage(err, "Could not save your progress."));
    } finally {
      setCompleting(false);
    }
  }

  return (
    // Negative margins cancel the app shell padding so the dark canvas is edge to edge.
    <div
      className={cn(
        "min-h-screen bg-navy-900 text-slate-100",
        // Signed-in pages sit in the padded app shell; public pages in a py-10 wrapper.
        isSignedIn ? "-m-4 sm:-m-6 md:-m-8" : "-my-10",
      )}
    >
      <div className="border-b border-slate-800 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm">
          <Link href={`/courses/${course.slug}`} className="text-indigo-300 hover:text-indigo-200">
            ← {courseState.title}
          </Link>
          <span className="text-slate-400">
            Lesson {index + 1} of {lessons.length}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <h1 className="font-jakarta text-2xl font-bold sm:text-3xl">{activeLesson.title}</h1>

        {!hasAccess ? (
          <Gate>
            <p className="font-medium text-slate-100">This lesson is locked.</p>
            <p className="mt-1">
              {enrolled
                ? "Complete the previous lesson to unlock it."
                : "Enroll in the course to continue past the free preview."}
            </p>
            <Button asChild className="mt-4 rounded-button bg-indigo-500 hover:bg-indigo-400">
              <Link href={`/courses/${course.slug}`}>Back to course</Link>
            </Button>
          </Gate>
        ) : (
          <>
            {activeLesson.videoUrl ? (
              <VideoPlayer key={activeLesson.id} src={activeLesson.videoUrl} />
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              {activeLesson.isCompleted ? (
                <span className="flex items-center gap-2 text-sm text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Lesson completed
                </span>
              ) : enrolled ? (
                <Button
                  type="button"
                  className="rounded-button bg-indigo-500 hover:bg-indigo-400"
                  disabled={completing}
                  onClick={() => void markComplete()}
                >
                  {completing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    "Mark lesson complete"
                  )}
                </Button>
              ) : !canParticipate ? (
                <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
                  <Link href={isSignedIn ? `/courses/${course.slug}` : "/login"}>
                    {isSignedIn ? "Enroll to track progress" : "Log in to enroll"}
                  </Link>
                </Button>
              ) : (
                <span className="text-sm text-slate-400">Previewing as course staff</span>
              )}

              {next && !next.isLocked ? (
                <Button
                  asChild
                  variant="outline"
                  className="rounded-button border-slate-700 bg-transparent text-slate-100 hover:bg-navy-800 hover:text-white"
                >
                  <Link href={lessonHref(next.id)}>
                    Next lesson
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : null}
              {courseDone ? (
                <Button
                  asChild
                  variant="outline"
                  className="rounded-button border-emerald-700 bg-transparent text-emerald-300 hover:bg-emerald-950 hover:text-emerald-200"
                >
                  <Link href="/certificates">
                    <Award className="h-4 w-4" />
                    View your certificate
                  </Link>
                </Button>
              ) : null}
              {completeError ? (
                <p className="text-sm text-red-400" role="alert">
                  {completeError}
                </p>
              ) : null}
            </div>
          </>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          {hasAccess ? (
            <Tabs defaultValue="lesson" className="min-w-0">
              <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-card border border-slate-800 bg-navy-800 p-1">
                <TabsTrigger value="lesson" className={TAB_TRIGGER}>
                  <BookOpen className="mr-1 h-4 w-4" />
                  Lesson
                </TabsTrigger>
                <TabsTrigger value="transcript" className={TAB_TRIGGER}>
                  <Subtitles className="mr-1 h-4 w-4" />
                  Transcript
                </TabsTrigger>
                <TabsTrigger value="summary" className={TAB_TRIGGER}>
                  <Sparkles className="mr-1 h-4 w-4" />
                  AI summary
                </TabsTrigger>
                <TabsTrigger value="notes" className={TAB_TRIGGER}>
                  <StickyNote className="mr-1 h-4 w-4" />
                  Notes
                </TabsTrigger>
                <TabsTrigger value="discussion" className={TAB_TRIGGER}>
                  <MessageSquare className="mr-1 h-4 w-4" />
                  Discussion
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="lesson"
                className="mt-4 rounded-card border border-slate-800 bg-navy-800/60 p-6"
              >
                {content ? (
                  <Markdown source={content} className="text-slate-200" />
                ) : (
                  <p className="text-sm text-slate-400">
                    This lesson has no written material — watch the video above.
                  </p>
                )}
              </TabsContent>

              <TabsContent
                value="transcript"
                className="mt-4 max-h-[min(480px,60vh)] overflow-y-auto rounded-card border border-slate-800 bg-navy-900/40 p-6"
              >
                {activeLesson.transcript ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">
                    {activeLesson.transcript}
                  </p>
                ) : (
                  <p className="text-sm text-slate-400">No transcript is available for this lesson.</p>
                )}
              </TabsContent>

              <TabsContent value="summary" className="mt-4">
                {!isSignedIn ? (
                  <Gate>
                    <Link href="/login" className="font-medium text-indigo-300 hover:underline">
                      Log in
                    </Link>{" "}
                    to generate AI summaries and practice questions.
                  </Gate>
                ) : content ? (
                  <AISummaryCard content={content} />
                ) : (
                  <Gate>There is no lesson text to summarise.</Gate>
                )}
              </TabsContent>

              <TabsContent value="notes" className="mt-4">
                {canParticipate ? (
                  <Notes key={activeLesson.id} lessonId={activeLesson.id} />
                ) : (
                  <Gate>Enroll in this course to keep private notes on each lesson.</Gate>
                )}
              </TabsContent>

              <TabsContent value="discussion" className="mt-4">
                {canParticipate ? (
                  <DiscussionThread key={activeLesson.id} lessonId={activeLesson.id} />
                ) : (
                  <Gate>Enroll in this course to join the lesson discussion.</Gate>
                )}
              </TabsContent>
            </Tabs>
          ) : (
            <div />
          )}

          <aside className="h-fit space-y-3 lg:sticky lg:top-24">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Lessons
            </h2>
            <Card className="border-slate-800 bg-navy-800/80">
              <CardContent className="space-y-1 p-3">
                {lessons.map((l) => {
                  const active = l.id === lesson.id;
                  const marker = l.isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-label="Completed" />
                  ) : l.isLocked ? (
                    <Lock className="h-4 w-4 shrink-0 text-slate-500" aria-label="Locked" />
                  ) : (
                    <span className="h-4 w-4 shrink-0 rounded-full border border-slate-500" />
                  );
                  const classes = cn(
                    "flex items-center gap-2 rounded-button px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-indigo-500 text-white"
                      : l.isLocked
                        ? "cursor-not-allowed text-slate-500"
                        : "text-slate-300 hover:bg-navy-700",
                  );
                  return l.isLocked && !active ? (
                    <div key={l.id} className={classes}>
                      {marker}
                      <span className="truncate">{l.title}</span>
                    </div>
                  ) : (
                    <Link
                      key={l.id}
                      href={lessonHref(l.id)}
                      aria-current={active ? "page" : undefined}
                      className={classes}
                    >
                      {marker}
                      <span className="truncate">{l.title}</span>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>

      {isSignedIn && hasAccess && content ? (
        <AIChatbot key={activeLesson.id} lessonTitle={activeLesson.title} lessonContent={content} />
      ) : null}
    </div>
  );
}
