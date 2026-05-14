"use client";

import { useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { nextApi } from "@/lib/api";
import type { QuizQuestion } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AIFeatureErrorBoundary } from "@/components/ai/AIFeatureErrorBoundary";

function AIQuizInner({ content }: { content: string }) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setErr(null);
    try {
      const { data } = await nextApi.post<{ questions: QuizQuestion[] }>(
        "/api/ai/quiz",
        { content, count: 3 },
      );
      setQuestions(data.questions);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Quiz generation failed.");
    } finally {
      setLoading(false);
    }
  }

  if (err) {
    throw new Error(err);
  }

  return (
    <div className="space-y-4">
      <Button
        type="button"
        onClick={() => void generate()}
        disabled={loading}
        className="rounded-button bg-indigo-500 hover:bg-indigo-400"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Wand2 className="h-4 w-4" />
        )}
        Generate quiz
      </Button>

      {loading && !questions?.length ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-card" />
          <Skeleton className="h-24 w-full rounded-card" />
        </div>
      ) : null}

      {questions?.map((q, idx) => (
        <Card key={q.id} className="rounded-card border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="font-jakarta text-base font-semibold">
              {idx + 1}. {q.question}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {q.options.map((opt, i) => (
              <div
                key={i}
                className="rounded-button border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <span className="font-medium text-indigo-600">
                  {String.fromCharCode(65 + i)}.
                </span>{" "}
                {opt}
              </div>
            ))}
            <p className="pt-2 text-xs text-slate-600">{q.explanation}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function AIQuizGenerator({ content }: { content: string }) {
  return (
    <AIFeatureErrorBoundary>
      <AIQuizInner content={content} />
    </AIFeatureErrorBoundary>
  );
}
