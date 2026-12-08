"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2, Wand2, X } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import type { InstructorLesson, Quiz, QuizQuestion } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type QuestionDraft = {
  key: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

type QuizDraft = {
  title: string;
  minutes: string;
  passPercent: string;
  isPublished: boolean;
  questions: QuestionDraft[];
};

let keySeq = 0;
const nextKey = () => `q${++keySeq}`;

function blankQuestion(): QuestionDraft {
  return { key: nextKey(), question: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" };
}

function fromQuestion(q: QuizQuestion): QuestionDraft {
  return {
    key: nextKey(),
    question: q.question,
    options: [...q.options],
    correctIndex: q.correctIndex ?? 0,
    explanation: q.explanation ?? "",
  };
}

function toDraft(quiz: Quiz | null): QuizDraft {
  if (!quiz) {
    return { title: "", minutes: "10", passPercent: "70", isPublished: false, questions: [blankQuestion()] };
  }
  return {
    title: quiz.title,
    minutes: String(Math.max(1, Math.round(quiz.timeLimit / 60))),
    passPercent: String(quiz.passPercent),
    isPublished: quiz.isPublished,
    questions: quiz.questions.map(fromQuestion),
  };
}

function validate(draft: QuizDraft): string | null {
  if (draft.title.trim().length < 2) return "Give the quiz a title.";
  const minutes = Number(draft.minutes);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
    return "Time limit must be between 1 and 180 minutes.";
  }
  const pass = Number(draft.passPercent);
  if (!Number.isInteger(pass) || pass < 0 || pass > 100) {
    return "Pass mark must be a whole percentage from 0 to 100.";
  }
  if (draft.isPublished && draft.questions.length === 0) {
    return "Add at least one question before publishing.";
  }
  for (const [i, q] of draft.questions.entries()) {
    const n = i + 1;
    if (!q.question.trim()) return `Question ${n} has no text.`;
    const filled = q.options.filter((o) => o.trim());
    if (filled.length !== q.options.length) return `Question ${n} has an empty option.`;
    if (filled.length < 2) return `Question ${n} needs at least two options.`;
    if (new Set(filled.map((o) => o.trim().toLowerCase())).size !== filled.length) {
      return `Question ${n} repeats an option.`;
    }
  }
  return null;
}

function payloadFrom(draft: QuizDraft) {
  return {
    title: draft.title.trim(),
    timeLimit: Math.round(Number(draft.minutes) * 60),
    passPercent: Number(draft.passPercent),
    isPublished: draft.isPublished,
    questions: draft.questions.map((q) => ({
      question: q.question.trim(),
      options: q.options.map((o) => o.trim()),
      correctIndex: q.correctIndex,
      explanation: q.explanation.trim(),
    })),
  };
}

const SELECT_CLASS =
  "flex h-9 w-full rounded-button border border-input bg-white px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

function AiDraftPanel({
  lessons,
  onQuestions,
}: {
  lessons: InstructorLesson[];
  onQuestions: (questions: QuizQuestion[]) => void;
}) {
  const usable = lessons.filter((l) => (l.content ?? "").trim() || l.transcript.trim());
  const [lessonId, setLessonId] = useState(usable[0]?.id ?? "");
  const [count, setCount] = useState("3");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (usable.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        Add lesson text or a transcript to draft questions with AI.
      </p>
    );
  }

  async function generate() {
    const lesson = usable.find((l) => l.id === lessonId);
    if (!lesson) return;
    setLoading(true);
    setError(null);
    try {
      const content = [lesson.title, lesson.content ?? "", lesson.transcript]
        .filter(Boolean)
        .join("\n\n")
        .slice(0, 60_000);
      const { data } = await nextApi.post<{ questions: QuizQuestion[] }>("/api/ai/quiz", {
        content,
        count: Number(count),
      });
      onQuestions(data.questions);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not draft questions. Try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2 rounded-card border border-indigo-100 bg-white p-3">
      <p className="flex items-center gap-2 text-sm font-medium text-navy-900">
        <Wand2 className="h-4 w-4 text-indigo-500" />
        Draft questions with AI
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1 space-y-1">
          <Label htmlFor="ai-lesson" className="text-xs">
            From lesson
          </Label>
          <select
            id="ai-lesson"
            className={SELECT_CLASS}
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
          >
            {usable.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>
        <div className="w-24 space-y-1">
          <Label htmlFor="ai-count" className="text-xs">
            How many
          </Label>
          <select
            id="ai-count"
            className={SELECT_CLASS}
            value={count}
            onChange={(e) => setCount(e.target.value)}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <Button
          type="button"
          variant="outline"
          className="rounded-button border-indigo-200"
          disabled={loading}
          onClick={() => void generate()}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
          Generate
        </Button>
      </div>
      <p className="text-xs text-slate-500">
        Questions are added below for you to check and edit. Nothing is saved until you
        save the quiz.
      </p>
      {error ? (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function QuizEditor({
  quiz,
  lessons,
  saving,
  error,
  onCancel,
  onSave,
}: {
  quiz: Quiz | null;
  lessons: InstructorLesson[];
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (draft: QuizDraft) => void;
}) {
  const [draft, setDraft] = useState<QuizDraft>(() => toDraft(quiz));
  const [localError, setLocalError] = useState<string | null>(null);

  const updateQuestion = (key: string, patch: Partial<QuestionDraft>) =>
    setDraft((d) => ({
      ...d,
      questions: d.questions.map((q) => (q.key === key ? { ...q, ...patch } : q)),
    }));

  function setOption(q: QuestionDraft, index: number, value: string) {
    updateQuestion(q.key, { options: q.options.map((o, i) => (i === index ? value : o)) });
  }

  function removeOption(q: QuestionDraft, index: number) {
    const options = q.options.filter((_, i) => i !== index);
    let correctIndex = q.correctIndex;
    if (index === q.correctIndex) correctIndex = 0;
    else if (index < q.correctIndex) correctIndex -= 1;
    updateQuestion(q.key, { options, correctIndex });
  }

  function addGenerated(questions: QuizQuestion[]) {
    setDraft((d) => {
      // Replace the untouched starter question instead of leaving it empty.
      const kept = d.questions.filter(
        (q) => q.question.trim() || q.options.some((o) => o.trim()),
      );
      return { ...d, questions: [...kept, ...questions.map(fromQuestion)] };
    });
  }

  return (
    <form
      className="space-y-5 rounded-card border border-indigo-100 bg-indigo-50/40 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const problem = validate(draft);
        setLocalError(problem);
        if (!problem) onSave(draft);
      }}
      noValidate
    >
      <div className="grid gap-4 md:grid-cols-[1fr_140px_140px]">
        <div className="space-y-1.5">
          <Label htmlFor="quiz-title">Quiz title</Label>
          <Input
            id="quiz-title"
            className="rounded-button bg-white"
            value={draft.title}
            maxLength={255}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
            autoFocus
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="quiz-minutes">Time limit (min)</Label>
          <Input
            id="quiz-minutes"
            type="number"
            min={1}
            max={180}
            className="rounded-button bg-white"
            value={draft.minutes}
            onChange={(e) => setDraft((d) => ({ ...d, minutes: e.target.value }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="quiz-pass">Pass mark (%)</Label>
          <Input
            id="quiz-pass"
            type="number"
            min={0}
            max={100}
            className="rounded-button bg-white"
            value={draft.passPercent}
            onChange={(e) => setDraft((d) => ({ ...d, passPercent: e.target.value }))}
          />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          checked={draft.isPublished}
          onChange={(e) => setDraft((d) => ({ ...d, isPublished: e.target.checked }))}
        />
        Published: enrolled learners can take this quiz
      </label>

      <AiDraftPanel lessons={lessons} onQuestions={addGenerated} />

      <ol className="space-y-4">
        {draft.questions.map((q, qi) => (
          <li key={q.key} className="space-y-3 rounded-card border border-slate-200 bg-white p-4">
            <div className="flex items-start gap-2">
              <span className="mt-2 text-sm font-semibold text-slate-400">{qi + 1}.</span>
              <Textarea
                aria-label={`Question ${qi + 1}`}
                rows={2}
                className="flex-1 rounded-button"
                placeholder="Question"
                value={q.question}
                onChange={(e) => updateQuestion(q.key, { question: e.target.value })}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-red-600 hover:bg-red-50"
                onClick={() =>
                  setDraft((d) => ({ ...d, questions: d.questions.filter((x) => x.key !== q.key) }))
                }
                aria-label={`Remove question ${qi + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <fieldset className="space-y-2 pl-6">
              <legend className="mb-1 text-xs text-slate-500">
                Options. Select the correct answer.
              </legend>
              {q.options.map((option, oi) => (
                <div key={oi} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`correct-${q.key}`}
                    className="h-4 w-4 text-emerald-600"
                    checked={q.correctIndex === oi}
                    onChange={() => updateQuestion(q.key, { correctIndex: oi })}
                    aria-label={`Option ${oi + 1} is correct`}
                  />
                  <Input
                    aria-label={`Option ${oi + 1}`}
                    className={`h-8 rounded-button ${q.correctIndex === oi ? "border-emerald-300 bg-emerald-50/50" : ""}`}
                    value={option}
                    maxLength={300}
                    onChange={(e) => setOption(q, oi, e.target.value)}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 shrink-0"
                    disabled={q.options.length <= 2}
                    onClick={() => removeOption(q, oi)}
                    aria-label={`Remove option ${oi + 1}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {q.options.length < 6 ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs text-indigo-600"
                  onClick={() => updateQuestion(q.key, { options: [...q.options, ""] })}
                >
                  <Plus className="h-3 w-3" />
                  Add option
                </Button>
              ) : null}
            </fieldset>
            <div className="pl-6">
              <Input
                aria-label={`Explanation for question ${qi + 1}`}
                className="h-8 rounded-button text-sm"
                placeholder="Explanation shown after submitting (optional)"
                value={q.explanation}
                maxLength={2000}
                onChange={(e) => updateQuestion(q.key, { explanation: e.target.value })}
              />
            </div>
          </li>
        ))}
      </ol>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="rounded-button"
        onClick={() => setDraft((d) => ({ ...d, questions: [...d.questions, blankQuestion()] }))}
      >
        <Plus className="h-4 w-4" />
        Add question
      </Button>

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
          {quiz ? "Save quiz" : "Create quiz"}
        </Button>
        <Button type="button" variant="outline" className="rounded-button" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Create, edit and delete the quizzes of one course. */
export function QuizBuilder({
  courseSlug,
  initialQuizzes,
  lessons,
}: {
  courseSlug: string;
  initialQuizzes: Quiz[];
  lessons: InstructorLesson[];
}) {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState(initialQuizzes);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function open(id: string | null) {
    setEditing(id);
    setError(null);
  }

  async function save(draft: QuizDraft) {
    setSaving(true);
    setError(null);
    try {
      if (editing === "new") {
        const { data } = await nextApi.post<{ quiz: Quiz }>(
          `/api/lms/instructor/courses/${encodeURIComponent(courseSlug)}/quizzes`,
          payloadFrom(draft),
        );
        setQuizzes((rows) => [...rows, data.quiz]);
      } else if (editing) {
        const { data } = await nextApi.put<{ quiz: Quiz }>(
          `/api/lms/instructor/quizzes/${editing}`,
          payloadFrom(draft),
        );
        setQuizzes((rows) => rows.map((row) => (row.id === data.quiz.id ? data.quiz : row)));
      }
      setEditing(null);
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not save the quiz."));
    } finally {
      setSaving(false);
    }
  }

  async function remove(quiz: Quiz) {
    if (!window.confirm(`Delete "${quiz.title}" and all learner attempts?`)) return;
    setBusyId(quiz.id);
    setError(null);
    try {
      await nextApi.delete(`/api/lms/instructor/quizzes/${quiz.id}`);
      setQuizzes((rows) => rows.filter((row) => row.id !== quiz.id));
      if (editing === quiz.id) setEditing(null);
      router.refresh();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not delete the quiz."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Quizzes are graded on the server. Learners see the answers only after
          submitting.
        </p>
        {editing !== "new" ? (
          <Button
            type="button"
            size="sm"
            className="rounded-button bg-indigo-500 hover:bg-indigo-400"
            onClick={() => open("new")}
          >
            <Plus className="h-4 w-4" />
            New quiz
          </Button>
        ) : null}
      </div>

      {error && editing === null ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      {quizzes.length === 0 && editing !== "new" ? (
        <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
          No quizzes yet.
        </p>
      ) : null}

      <ul className="space-y-2">
        {quizzes.map((quiz) => (
          <li key={quiz.id} className="space-y-2">
            <div className="flex items-center gap-3 rounded-card border border-slate-200 bg-white p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-navy-900">{quiz.title}</p>
                <p className="text-xs text-slate-500">
                  {quiz.questions.length} {quiz.questions.length === 1 ? "question" : "questions"} ·{" "}
                  {Math.round(quiz.timeLimit / 60)} min · pass at {quiz.passPercent}%
                </p>
              </div>
              <Badge
                variant="secondary"
                className={
                  quiz.isPublished
                    ? "rounded-badge bg-emerald-50 text-emerald-800"
                    : "rounded-badge bg-amber-50 text-amber-900"
                }
              >
                {quiz.isPublished ? "Published" : "Draft"}
              </Badge>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => open(editing === quiz.id ? null : quiz.id)}
                aria-label={`Edit ${quiz.title}`}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                disabled={busyId === quiz.id}
                onClick={() => void remove(quiz)}
                aria-label={`Delete ${quiz.title}`}
              >
                {busyId === quiz.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </Button>
            </div>
            {editing === quiz.id ? (
              <QuizEditor
                key={quiz.id}
                quiz={quiz}
                lessons={lessons}
                saving={saving}
                error={error}
                onCancel={() => open(null)}
                onSave={(draft) => void save(draft)}
              />
            ) : null}
          </li>
        ))}
      </ul>

      {editing === "new" ? (
        <QuizEditor
          key="new"
          quiz={null}
          lessons={lessons}
          saving={saving}
          error={error}
          onCancel={() => open(null)}
          onSave={(draft) => void save(draft)}
        />
      ) : null}
    </div>
  );
}
