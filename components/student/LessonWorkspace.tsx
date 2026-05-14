"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageSquare, StickyNote, Subtitles } from "lucide-react";
import type { Course, Lesson } from "@/lib/types";
import { VideoPlayer } from "@/components/shared/VideoPlayer";
import { DiscussionThread } from "@/components/shared/DiscussionThread";
import { AISummaryCard } from "@/components/ai/AISummaryCard";
import { AIChatbot } from "@/components/ai/AIChatbot";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const DEMO_TRANSCRIPT = `[00:00] Welcome back. In this segment we connect the intuition of attention to the actual tensor operations you will implement in the lab.

[00:42] First, recall that each token produces a query vector and a key vector through learned linear projections. The dot product measures compatibility.

[01:18] We scale by the square root of the head dimension to keep softmax gradients stable as dimensionality grows.

[01:55] Multi-head attention repeats this process in parallel subspaces so the model can capture complementary patterns—syntax, coreference, and long-range dependencies.

[02:40] In the next clip, we will walk through masking for padding tokens and causal autoregressive decoding.`;

export function LessonWorkspace({
  course,
  lesson,
  lessonContent,
}: {
  course: Course;
  lesson: Lesson;
  lessonContent: string;
}) {
  const [notes, setNotes] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);

  const videoSrc =
    lesson.videoUrl ??
    "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

  return (
    <div className="min-h-screen bg-navy-900 text-slate-100">
      <div className="border-b border-slate-800 bg-navy-900/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm">
          <Link
            href={`/courses/${course.slug}`}
            className="text-indigo-300 hover:text-indigo-200"
          >
            ← Back to course
          </Link>
          <span className="truncate text-slate-400">{course.title}</span>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <VideoPlayer src={videoSrc} />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
          <Tabs defaultValue="summary" className="min-w-0">
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-card border border-slate-800 bg-navy-800 p-1">
              <TabsTrigger
                value="notes"
                className="rounded-button data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
              >
                <StickyNote className="mr-1 h-4 w-4" />
                Notes
              </TabsTrigger>
              <TabsTrigger
                value="transcript"
                className="rounded-button data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
              >
                <Subtitles className="mr-1 h-4 w-4" />
                Transcript
              </TabsTrigger>
              <TabsTrigger
                value="summary"
                className="rounded-button data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
              >
                AI Summary
              </TabsTrigger>
              <TabsTrigger
                value="discussion"
                className="rounded-button data-[state=active]:bg-indigo-500 data-[state=active]:text-white"
              >
                <MessageSquare className="mr-1 h-4 w-4" />
                Discussion
              </TabsTrigger>
            </TabsList>
            <TabsContent value="notes" className="mt-4 rounded-card border border-slate-800 bg-navy-800/60 p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-200">Private notes</p>
                {notesSaved ? (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
                    Saved locally
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">Not synced — demo only</span>
                )}
              </div>
              <Textarea
                value={notes}
                onChange={(e) => {
                  setNotes(e.target.value);
                  setNotesSaved(false);
                }}
                placeholder="Capture takeaways, questions for office hours, or links to resources…"
                className="min-h-[200px] rounded-card border-slate-700 bg-navy-900 text-slate-100 placeholder:text-slate-500"
              />
              <div className="mt-4 flex justify-end">
                <Button
                  type="button"
                  className="rounded-button bg-indigo-500 hover:bg-indigo-400"
                  onClick={() => setNotesSaved(true)}
                >
                  Save notes
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="transcript" className="mt-4 rounded-card border border-slate-800 bg-navy-900/40 p-0">
              <ScrollArea className="h-[min(420px,55vh)] p-6">
                <pre className="whitespace-pre-wrap font-dm text-sm leading-relaxed text-slate-300">
                  {DEMO_TRANSCRIPT}
                </pre>
              </ScrollArea>
            </TabsContent>
            <TabsContent value="summary" className="mt-4">
              <AISummaryCard content={lessonContent} />
            </TabsContent>
            <TabsContent value="discussion" className="mt-4">
              <DiscussionThread />
            </TabsContent>
          </Tabs>

          <aside className="space-y-3 lg:sticky lg:top-28 h-fit">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Lessons
            </h3>
            <Card className="border-slate-800 bg-navy-800/80">
              <CardContent className="space-y-1 p-3">
                {course.lessons.map((l) => {
                  const active = l.id === lesson.id;
                  return (
                    <Link
                      key={l.id}
                      href={`/courses/${course.slug}/learn/${l.id}`}
                      className={cn(
                        "flex items-center gap-2 rounded-button px-3 py-2 text-sm transition-colors",
                        active
                          ? "bg-indigo-500 text-white"
                          : "text-slate-300 hover:bg-navy-700",
                      )}
                    >
                      {l.isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <span className="h-4 w-4 shrink-0 rounded-full border border-slate-500" />
                      )}
                      <span className="truncate">{l.title}</span>
                    </Link>
                  );
                })}
              </CardContent>
            </Card>
          </aside>
        </div>
      </div>
      <AIChatbot />
    </div>
  );
}
