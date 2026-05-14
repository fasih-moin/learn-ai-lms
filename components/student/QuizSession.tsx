"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import type { Quiz } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

type Phase = "active" | "results";

function formatTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ScoreGauge({ score }: { score: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, score)) / 100) * c;
  return (
    <div className="relative mx-auto h-40 w-40">
      <svg className="-rotate-90" viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          className="text-slate-200"
        />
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
          className="text-indigo-500 transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-jakarta text-3xl font-bold text-navy-900">
          {Math.round(score)}%
        </span>
        <span className="text-xs text-slate-500">Score</span>
      </div>
    </div>
  );
}

export function QuizSession({ quiz }: { quiz: Quiz }) {
  const [phase, setPhase] = useState<Phase>("active");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() =>
    quiz.questions.map(() => -1),
  );
  const [remaining, setRemaining] = useState(quiz.timeLimit);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setPhase("results");
  }, []);

  useEffect(() => {
    if (phase !== "active") return;
    const id = window.setInterval(() => {
      setRemaining((s) => {
        if (s <= 1) {
          finish();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, finish]);

  const scorePct = useMemo(() => {
    let correct = 0;
    quiz.questions.forEach((q, i) => {
      if (answers[i] === q.correctIndex) correct += 1;
    });
    return quiz.questions.length
      ? (correct / quiz.questions.length) * 100
      : 0;
  }, [answers, quiz.questions]);

  const q = quiz.questions[index];
  const answered = answers[index] >= 0;

  function selectOption(optionIndex: number) {
    if (phase !== "active") return;
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = optionIndex;
      return next;
    });
  }

  function goNext() {
    if (index < quiz.questions.length - 1) setIndex((i) => i + 1);
    else finish();
  }

  function goPrev() {
    if (index > 0) setIndex((i) => i - 1);
  }

  if (phase === "results") {
    return (
      <div className="mx-auto max-w-3xl space-y-10 px-4 py-10">
        <div className="text-center">
          <h1 className="font-jakarta text-2xl font-bold text-navy-900">
            Quiz complete
          </h1>
          <p className="mt-2 text-slate-600">{quiz.title}</p>
        </div>
        <ScoreGauge score={scorePct} />
        <div className="space-y-4">
          <h2 className="font-jakarta text-lg font-semibold text-navy-900">
            Review
          </h2>
          {quiz.questions.map((question, i) => {
            const picked = answers[i];
            const ok = picked === question.correctIndex;
            return (
              <Card key={question.id} className="rounded-card border-slate-200">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start gap-2">
                    {ok ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                    ) : (
                      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
                    )}
                    <div>
                      <p className="font-medium text-navy-900">
                        {i + 1}. {question.question}
                      </p>
                      <p className="mt-2 text-sm text-slate-600">
                        Your answer:{" "}
                        <span className="font-medium text-navy-800">
                          {picked >= 0
                            ? `${String.fromCharCode(65 + picked)}. ${question.options[picked]}`
                            : "—"}
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        Correct:{" "}
                        <span className="font-medium text-success">
                          {String.fromCharCode(65 + question.correctIndex)}.{" "}
                          {question.options[question.correctIndex]}
                        </span>
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {question.explanation}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild variant="outline" className="rounded-button">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
          <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
            <Link href="/courses">Browse courses</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16 pt-4">
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Time remaining
            </p>
            <p
              className={cn(
                "font-jakarta text-2xl font-bold tabular-nums",
                remaining <= 60 ? "text-danger" : "text-navy-900",
              )}
            >
              {formatTime(remaining)}
            </p>
          </div>
          <div className="min-w-[180px] flex-1 sm:max-w-xs">
            <p className="mb-1 text-right text-xs text-slate-500">
              Question {index + 1} of {quiz.questions.length}
            </p>
            <Progress
              value={(100 * (index + 1)) / quiz.questions.length}
              className="h-2 bg-slate-200"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-3xl space-y-8 px-4 sm:px-6">
        <div className="flex flex-wrap justify-center gap-2">
          {quiz.questions.map((_, i) => (
            <button
              key={quiz.questions[i].id}
              type="button"
              onClick={() => setIndex(i)}
              className={cn(
                "h-3 w-3 rounded-full border-2 transition-colors",
                i === index
                  ? "border-indigo-600 bg-indigo-500"
                  : answers[i] >= 0
                    ? "border-success bg-success/30"
                    : "border-slate-300 bg-white",
              )}
              aria-label={`Go to question ${i + 1}`}
            />
          ))}
        </div>

        <Card className="rounded-card border-slate-200 shadow-md">
          <CardContent className="space-y-6 p-6 sm:p-8">
            <h2 className="font-jakarta text-xl font-semibold leading-snug text-navy-900">
              {q.question}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {q.options.map((opt, i) => {
                const letter = String.fromCharCode(65 + i);
                const selected = answers[index] === i;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => selectOption(i)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-button border-2 px-4 py-4 text-left text-sm transition-all",
                      selected
                        ? "border-indigo-500 bg-indigo-50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50",
                    )}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-indigo-600">
                      {letter}
                    </span>
                    <span className="text-slate-800">{opt}</span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            className="rounded-button"
            onClick={goPrev}
            disabled={index === 0}
          >
            Previous
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              className="rounded-button text-slate-600"
              asChild
            >
              <Link href="/dashboard">Exit</Link>
            </Button>
            <Button
              type="button"
              className="rounded-button bg-indigo-500 hover:bg-indigo-400"
              onClick={goNext}
              disabled={!answered}
            >
              {index === quiz.questions.length - 1 ? "Submit" : "Next"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
