"use client";

import { useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import type { QuizQuestion } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** On-demand practice questions; picking an option reveals the answer. */
export function AIQuizGenerator({ content }: { content: string }) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const { data } = await nextApi.post<{ questions: QuizQuestion[] }>("/api/ai/quiz", {
        content,
        count: 3,
      });
      setQuestions(data.questions);
      setPicked({});
    } catch (err) {
      setError(apiErrorMessage(err, "Quiz generation failed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Button
        type="button"
        onClick={() => void generate()}
        disabled={loading}
        className="rounded-button bg-indigo-500 hover:bg-indigo-400"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
        {questions ? "New practice questions" : "Generate practice questions"}
      </Button>

      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      {loading && !questions ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-card" />
          <Skeleton className="h-24 w-full rounded-card" />
        </div>
      ) : null}

      {questions?.map((q, idx) => {
        const choice = picked[q.id];
        const answered = choice !== undefined;
        return (
          <Card key={q.id} className="rounded-card border-slate-200">
            <CardHeader className="pb-2">
              <CardTitle className="font-jakarta text-base font-semibold">
                {idx + 1}. {q.question}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {q.options.map((opt, i) => {
                const isCorrect = i === q.correctIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={answered}
                    onClick={() => setPicked((prev) => ({ ...prev, [q.id]: i }))}
                    className={cn(
                      "block w-full rounded-button border px-3 py-2 text-left transition-colors",
                      !answered && "border-slate-200 bg-slate-50 hover:border-indigo-300",
                      answered && isCorrect && "border-emerald-300 bg-emerald-50",
                      answered && !isCorrect && choice === i && "border-red-300 bg-red-50",
                      answered && !isCorrect && choice !== i && "border-slate-200 bg-slate-50 opacity-70",
                    )}
                  >
                    <span className="font-medium text-indigo-600">
                      {String.fromCharCode(65 + i)}.
                    </span>{" "}
                    {opt}
                  </button>
                );
              })}
              {answered ? (
                <p className="pt-2 text-xs text-slate-600">
                  <span className="font-semibold">
                    {choice === q.correctIndex ? "Correct. " : "Not quite. "}
                  </span>
                  {q.explanation}
                </p>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
