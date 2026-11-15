"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import type { Quiz, QuizResult } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ScoreGauge({ score, passed }: { score: number; passed: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, score)) / 100) * c;
  return (
    <div className="relative mx-auto h-40 w-40">
      <svg className="-rotate-90" viewBox="0 0 120 120" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-200" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={passed ? "text-emerald-500" : "text-indigo-500"}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-jakarta text-3xl font-bold text-navy-900">{Math.round(score)}%</span>
        <span className="text-xs text-slate-500">Score</span>
      </div>
    </div>
  );
}

function Results({ quiz, result, onRetake }: { quiz: Quiz; result: QuizResult; onRetake: () => void }) {
  const { attempt, review } = result;
  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-10">
      <div className="text-center">
        <h1 className="font-jakarta text-2xl font-bold text-navy-900">Quiz complete</h1>
        <p className="mt-2 text-slate-600">{quiz.title}</p>
      </div>
      <ScoreGauge score={attempt.score} passed={attempt.passed} />
      <p className="text-center text-sm text-slate-700" role="status">
        {attempt.correct} of {attempt.total} correct ·{" "}
        <span className={attempt.passed ? "font-semibold text-emerald-700" : "font-semibold text-navy-900"}>
          {attempt.passed
            ? "Passed"
            : `${attempt.passPercent}% needed to pass — review the answers and try again`}
        </span>
      </p>
      <div className="space-y-4">
        <h2 className="font-jakarta text-lg font-semibold text-navy-900">Review</h2>
        {review.map((question, i) => {
          const ok = question.picked === question.correctIndex;
          return (
            <Card key={question.id} className="rounded-card border-slate-200">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start gap-2">
                  {ok ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-label="Correct" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-label="Incorrect" />
                  )}
                  <div>
                    <p className="font-medium text-navy-900">
                      {i + 1}. {question.question}
                    </p>
                    <p className="mt-2 text-sm text-slate-600">
                      Your answer:{" "}
                      <span className="font-medium text-navy-800">
                        {question.picked >= 0 && question.options[question.picked] !== undefined
                          ? `${String.fromCharCode(65 + question.picked)}. ${question.options[question.picked]}`
                          : "Not answered"}
                      </span>
                    </p>
                    {!ok ? (
                      <p className="mt-1 text-sm text-slate-600">
                        Correct:{" "}
                        <span className="font-medium text-emerald-700">
                          {String.fromCharCode(65 + question.correctIndex)}.{" "}
                          {question.options[question.correctIndex]}
                        </span>
                      </p>
                    ) : null}
                    {question.explanation ? (
                      <p className="mt-2 text-xs text-slate-500">{question.explanation}</p>
                    ) : null}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button type="button" variant="outline" className="rounded-button" onClick={onRetake}>
          Retake quiz
        </Button>
        <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
          <Link href={`/courses/${quiz.courseSlug}`}>Back to course</Link>
        </Button>
      </div>
    </div>
  );
}

export function QuizSession({ quiz }: { quiz: Quiz }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() => quiz.questions.map(() => -1));
  const [remaining, setRemaining] = useState(quiz.timeLimit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);

  // The timer callback must always see the latest answers.
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const submittedRef = useRef(false);

  const submit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const { data } = await nextApi.post<QuizResult>(`/api/lms/quizzes/${quiz.id}/submit`, {
        answers: answersRef.current,
      });
      setResult(data);
    } catch (err) {
      submittedRef.current = false;
      setError(apiErrorMessage(err, "Could not submit your answers. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }, [quiz.id]);

  const active = !result;
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setRemaining((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  // Time is up: hand in whatever has been answered.
  useEffect(() => {
    if (active && remaining === 0) void submit();
  }, [active, remaining, submit]);

  function retake() {
    submittedRef.current = false;
    setResult(null);
    setAnswers(quiz.questions.map(() => -1));
    setIndex(0);
    setRemaining(quiz.timeLimit);
    setError(null);
  }

  if (result) return <Results quiz={quiz} result={result} onRetake={retake} />;

  const q = quiz.questions[index];
  const isLast = index === quiz.questions.length - 1;
  const unanswered = answers.filter((a) => a < 0).length;
  const timeUp = remaining === 0;

  return (
    <div className="-m-4 min-h-screen bg-slate-50 pb-16 sm:-m-6 md:-m-8">
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6 md:top-16">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {quiz.title} · time remaining
            </p>
            <p
              className={cn(
                "font-jakarta text-2xl font-bold tabular-nums",
                remaining <= 60 ? "text-danger" : "text-navy-900",
              )}
              role="timer"
            >
              {formatTime(remaining)}
            </p>
          </div>
          <div className="min-w-[180px] flex-1 sm:max-w-xs">
            <p className="mb-1 text-right text-xs text-slate-500">
              Question {index + 1} of {quiz.questions.length}
            </p>
            <Progress
              value={(100 * (quiz.questions.length - unanswered)) / quiz.questions.length}
              className="h-2 bg-slate-200"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-8 px-4 sm:px-6">
        <div className="flex flex-wrap justify-center gap-2">
          {quiz.questions.map((question, i) => (
            <button
              key={question.id}
              type="button"
              onClick={() => setIndex(i)}
              className={cn(
                "h-7 w-7 rounded-full border-2 text-xs font-semibold transition-colors",
                i === index
                  ? "border-indigo-600 bg-indigo-500 text-white"
                  : answers[i] >= 0
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-slate-300 bg-white text-slate-500",
              )}
              aria-label={`Question ${i + 1}${answers[i] >= 0 ? " (answered)" : ""}`}
              aria-current={i === index ? "step" : undefined}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <Card className="rounded-card border-slate-200 shadow-md">
          <CardContent className="space-y-6 p-6 sm:p-8">
            <h2 className="font-jakarta text-xl font-semibold leading-snug text-navy-900">
              {q.question}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Answer options">
              {q.options.map((opt, i) => {
                const selected = answers[index] === i;
                return (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={submitting || timeUp}
                    onClick={() =>
                      setAnswers((prev) => prev.map((a, qi) => (qi === index ? i : a)))
                    }
                    className={cn(
                      "flex w-full items-start gap-3 rounded-button border-2 px-4 py-4 text-left text-sm transition-all",
                      selected
                        ? "border-indigo-500 bg-indigo-50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50",
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-indigo-600">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="text-slate-800">{opt}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {error ? (
          <p className="text-center text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            className="rounded-button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
          >
            Previous
          </Button>
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" className="rounded-button text-slate-600" asChild>
              <Link href={`/courses/${quiz.courseSlug}`}>Exit</Link>
            </Button>
            {!isLast ? (
              <Button
                type="button"
                variant="outline"
                className="rounded-button"
                onClick={() => setIndex((i) => i + 1)}
              >
                Next
              </Button>
            ) : null}
            <Button
              type="button"
              className="rounded-button bg-indigo-500 hover:bg-indigo-400"
              disabled={submitting}
              onClick={() => {
                if (
                  unanswered === 0 ||
                  timeUp ||
                  window.confirm(
                    `You have ${unanswered} unanswered question${unanswered > 1 ? "s" : ""}. Submit anyway?`,
                  )
                ) {
                  void submit();
                }
              }}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Submit quiz
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
