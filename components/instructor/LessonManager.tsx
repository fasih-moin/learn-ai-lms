"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookOpenText,
  ClipboardList,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { formatDuration } from "@/lib/format";
import type { InstructorLesson } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Draft = {
  title: string;
  type: InstructorLesson["type"];
  duration: string;
  videoUrl: string;
  content: string;
  transcript: string;
};

const EMPTY_DRAFT: Draft = {
  title: "",
  type: "video",
  duration: "10",
  videoUrl: "",
  content: "",
  transcript: "",
};

function toDraft(lesson: InstructorLesson): Draft {
  return {
    title: lesson.title,
    type: lesson.type,
    duration: String(lesson.duration),
    videoUrl: lesson.videoUrl ?? "",
    content: lesson.content ?? "",
    transcript: lesson.transcript ?? "",
  };
}

function validate(draft: Draft): string | null {
  if (draft.title.trim().length < 2) return "Give the lesson a title.";
  const minutes = Number(draft.duration);
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 600) {
    return "Duration must be a whole number of minutes between 0 and 600.";
  }
  if (draft.videoUrl.trim() && !/^https?:\/\/\S+$/i.test(draft.videoUrl.trim())) {
    return "Video URL must be a full http(s) link.";
  }
  if (draft.type === "video" && !draft.videoUrl.trim() && !draft.content.trim()) {
    return "A video lesson needs a video URL or some lesson text.";
  }
  if (draft.type !== "video" && !draft.content.trim()) {
    return "Add the lesson text.";
  }
  return null;
}

const TYPE_ICON = {
  video: Video,
  reading: BookOpenText,
  quiz: ClipboardList,
} as const;

const SELECT_CLASS =
  "flex h-9 w-full rounded-button border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

function LessonEditor({
  initial,
  saving,
  error,
  onCancel,
  onSave,
  submitLabel,
}: {
  initial: Draft;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (draft: Draft) => void;
  submitLabel: string;
}) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [localError, setLocalError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  return (
    <form
      className="space-y-4 rounded-card border border-indigo-100 bg-indigo-50/40 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const problem = validate(draft);
        setLocalError(problem);
        if (!problem) onSave(draft);
      }}
      noValidate
    >
      <div className="grid gap-4 md:grid-cols-[1fr_160px_120px]">
        <div className="space-y-1.5">
          <Label htmlFor="lesson-title">Title</Label>
          <Input
            id="lesson-title"
            className="rounded-button bg-white"
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            maxLength={255}
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lesson-type">Type</Label>
          <select
            id="lesson-type"
            className={`${SELECT_CLASS} bg-white`}
            value={draft.type}
            onChange={(e) => set("type", e.target.value as Draft["type"])}
          >
            <option value="video">Video</option>
            <option value="reading">Reading</option>
            <option value="quiz">Quiz / exercise</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lesson-duration">Minutes</Label>
          <Input
            id="lesson-duration"
            type="number"
            min={0}
            max={600}
            className="rounded-button bg-white"
            value={draft.duration}
            onChange={(e) => set("duration", e.target.value)}
          />
        </div>
      </div>
      {draft.type === "video" ? (
        <div className="space-y-1.5">
          <Label htmlFor="lesson-video">Video URL</Label>
          <Input
            id="lesson-video"
            className="rounded-button bg-white"
            placeholder="https://…/lecture.mp4"
            inputMode="url"
            value={draft.videoUrl}
            onChange={(e) => set("videoUrl", e.target.value)}
          />
          <p className="text-xs text-slate-500">
            A direct link to a video file (MP4 or WebM). YouTube and Vimeo page links
            do not play in the lesson player.
          </p>
        </div>
      ) : null}
      <div className="space-y-1.5">
        <Label htmlFor="lesson-content">Lesson text (Markdown)</Label>
        <Textarea
          id="lesson-content"
          rows={8}
          className="rounded-card bg-white font-mono text-sm"
          value={draft.content}
          onChange={(e) => set("content", e.target.value)}
        />
        <p className="text-xs text-slate-500">
          Shown below the video, used for the AI summary and AI quiz questions.
        </p>
      </div>
      {draft.type === "video" ? (
        <div className="space-y-1.5">
          <Label htmlFor="lesson-transcript">Transcript</Label>
          <Textarea
            id="lesson-transcript"
            rows={4}
            className="rounded-card bg-white text-sm"
            value={draft.transcript}
            onChange={(e) => set("transcript", e.target.value)}
          />
        </div>
      ) : null}
      {localError || error ? (
        <p role="alert" className="text-sm text-red-600">
          {localError ?? error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button
          type="submit"
          disabled={saving}
          className="rounded-button bg-indigo-500 hover:bg-indigo-400"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {submitLabel}
        </Button>
        <Button type="button" variant="outline" className="rounded-button" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function payloadFrom(draft: Draft) {
  return {
    title: draft.title.trim(),
    type: draft.type,
    duration: Number(draft.duration),
    videoUrl: draft.type === "video" ? draft.videoUrl.trim() || null : null,
    content: draft.content,
    transcript: draft.type === "video" ? draft.transcript : "",
  };
}

/** Add, edit, reorder and delete the lessons of one course. */
export function LessonManager({
  courseSlug,
  courseStatus,
  initialLessons,
}: {
  courseSlug: string;
  courseStatus: "draft" | "published";
  initialLessons: InstructorLesson[];
}) {
  const router = useRouter();
  const [lessons, setLessons] = useState(initialLessons);
  /** Lesson id being edited, "new" for the add form, or null. */
  const [editing, setEditing] = useState<string | null>(
    initialLessons.length === 0 ? "new" : null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const base = `/api/lms/instructor/courses/${encodeURIComponent(courseSlug)}`;

  function open(id: string | null) {
    setEditing(id);
    setError(null);
  }

  async function save(draft: Draft) {
    setSaving(true);
    setError(null);
    try {
      if (editing === "new") {
        const { data } = await nextApi.post<{ lesson: InstructorLesson }>(
          `${base}/lessons`,
          payloadFrom(draft),
        );
        setLessons((rows) => [...rows, data.lesson]);
      } else if (editing) {
        const { data } = await nextApi.patch<{ lesson: InstructorLesson }>(
          `/api/lms/instructor/lessons/${editing}`,
          payloadFrom(draft),
        );
        setLessons((rows) => rows.map((row) => (row.id === data.lesson.id ? data.lesson : row)));
      }
      setEditing(null);
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not save the lesson."));
    } finally {
      setSaving(false);
    }
  }

  async function move(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= lessons.length) return;
    const previous = lessons;
    const next = [...lessons];
    [next[index], next[target]] = [next[target], next[index]];
    setLessons(next);
    setError(null);
    try {
      const { data } = await nextApi.post<{ lessons: InstructorLesson[] }>(
        `${base}/lessons/reorder`,
        { order: next.map((l) => l.id) },
      );
      setLessons(data.lessons);
      router.refresh();
    } catch (err) {
      setLessons(previous);
      setError(apiErrorMessage(err, "Could not reorder lessons."));
    }
  }

  async function remove(lesson: InstructorLesson) {
    if (!window.confirm(`Delete "${lesson.title}"? Learner progress on it is lost.`)) return;
    setBusyId(lesson.id);
    setError(null);
    try {
      await nextApi.delete(`/api/lms/instructor/lessons/${lesson.id}`);
      setLessons((rows) => rows.filter((row) => row.id !== lesson.id));
      if (editing === lesson.id) setEditing(null);
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not delete the lesson."));
    } finally {
      setBusyId(null);
    }
  }

  const totalMinutes = lessons.reduce((sum, l) => sum + l.duration, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"} ·{" "}
          {formatDuration(totalMinutes)} total. The first lesson is a free preview.
        </p>
        {editing !== "new" ? (
          <Button
            type="button"
            size="sm"
            className="rounded-button bg-indigo-500 hover:bg-indigo-400"
            onClick={() => open("new")}
          >
            <Plus className="h-4 w-4" />
            Add lesson
          </Button>
        ) : null}
      </div>

      {error && editing === null ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      {lessons.length === 0 && editing !== "new" ? (
        <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
          No lessons yet. Add one to be able to publish this course.
        </p>
      ) : null}

      <ol className="space-y-2">
        {lessons.map((lesson, index) => {
          const Icon = TYPE_ICON[lesson.type] ?? Video;
          const lastPublished = courseStatus === "published" && lessons.length === 1;
          return (
            <li key={lesson.id} className="space-y-2">
              <div className="flex items-center gap-3 rounded-card border border-slate-200 bg-white p-3">
                <span className="w-6 shrink-0 text-center text-sm font-semibold text-slate-400">
                  {index + 1}
                </span>
                <Icon className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-navy-900">{lesson.title}</p>
                  <p className="text-xs text-slate-500">
                    <span className="capitalize">{lesson.type}</span> ·{" "}
                    {formatDuration(lesson.duration)}
                    {index === 0 ? " · Free preview" : ""}
                  </p>
                </div>
                {!lesson.content && !lesson.videoUrl ? (
                  <Badge variant="secondary" className="rounded-badge bg-amber-50 text-amber-900">
                    Empty
                  </Badge>
                ) : null}
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    disabled={index === 0}
                    onClick={() => void move(index, -1)}
                    aria-label={`Move ${lesson.title} up`}
                  >
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    disabled={index === lessons.length - 1}
                    onClick={() => void move(index, 1)}
                    aria-label={`Move ${lesson.title} down`}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => open(editing === lesson.id ? null : lesson.id)}
                    aria-label={`Edit ${lesson.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                    disabled={busyId === lesson.id || lastPublished}
                    title={lastPublished ? "Unpublish the course to remove its only lesson" : undefined}
                    onClick={() => void remove(lesson)}
                    aria-label={`Delete ${lesson.title}`}
                  >
                    {busyId === lesson.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
              {editing === lesson.id ? (
                <LessonEditor
                  key={lesson.id}
                  initial={toDraft(lesson)}
                  saving={saving}
                  error={error}
                  onCancel={() => open(null)}
                  onSave={(draft) => void save(draft)}
                  submitLabel="Save lesson"
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      {editing === "new" ? (
        <LessonEditor
          key="new"
          initial={EMPTY_DRAFT}
          saving={saving}
          error={error}
          onCancel={() => open(null)}
          onSave={(draft) => void save(draft)}
          submitLabel="Add lesson"
        />
      ) : null}
    </div>
  );
}
