"use client";

import { useEffect, useState } from "react";
import { Bot, Sparkles } from "lucide-react";
import { nextApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AIFeatureErrorBoundary } from "@/components/ai/AIFeatureErrorBoundary";
import { AIQuizGenerator } from "@/components/ai/AIQuizGenerator";

function AISummaryInner({ content }: { content: string }) {
  const [summary, setSummary] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const { data } = await nextApi.post<{ summary: string[] }>(
          "/api/ai/summarize",
          { content },
        );
        if (!cancelled) setSummary(data.summary);
      } catch (e) {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : "Could not load summary.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [content, revision]);

  if (loading) {
    return (
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
        </CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-[92%]" />
          <Skeleton className="h-3 w-[88%]" />
        </CardContent>
      </Card>
    );
  }

  if (err) {
    throw new Error(err);
  }

  return (
    <Card className="rounded-card border-slate-200 shadow-sm">
      <CardHeader className="flex flex-row items-center gap-3 space-y-0 pb-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-button bg-indigo-100 text-indigo-600">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-jakarta text-lg font-semibold text-navy-900">
            AI summary
          </h3>
          <p className="text-sm text-slate-600">Concise takeaways from this lesson.</p>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="list-inside list-disc space-y-2 text-sm leading-relaxed text-slate-700">
          {(summary ?? []).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="flex flex-col items-stretch gap-4 border-t border-slate-100 pt-6">
        <AIQuizGenerator content={content} />
        <Button
          variant="outline"
          size="sm"
          className="rounded-button border-indigo-200 text-indigo-600 hover:bg-indigo-50"
          type="button"
          onClick={() => setRevision((r) => r + 1)}
        >
          <Sparkles className="h-4 w-4" />
          Regenerate summary
        </Button>
      </CardFooter>
    </Card>
  );
}

export function AISummaryCard({ content }: { content: string }) {
  return (
    <AIFeatureErrorBoundary>
      <AISummaryInner content={content} />
    </AIFeatureErrorBoundary>
  );
}
