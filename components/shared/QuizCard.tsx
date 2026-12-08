import Link from "next/link";
import { Clock, ListChecks, Trophy } from "lucide-react";
import type { QuizSummary } from "@/lib/types";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function QuizCard({ quiz }: { quiz: QuizSummary }) {
  const mins = Math.ceil(quiz.timeLimit / 60);
  const taken = quiz.bestScore != null;
  return (
    <Card className="flex flex-col rounded-card border-slate-200 shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="flex-1 space-y-2 p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
          {quiz.courseTitle}
        </p>
        <h3 className="font-jakarta text-lg font-semibold text-navy-900">{quiz.title}</h3>
        <div className="flex flex-wrap gap-4 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <ListChecks className="h-4 w-4 text-indigo-500" />
            {quiz.questionCount} questions
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-slate-400" />
            {mins} min limit
          </span>
          {taken ? (
            <span className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-500" />
              Best {quiz.bestScore}%
            </span>
          ) : null}
        </div>
      </CardContent>
      <CardFooter className="border-t border-slate-100 px-6 py-4">
        <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
          <Link href={`/quiz/${quiz.id}`}>{taken ? "Retake quiz" : "Start quiz"}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
