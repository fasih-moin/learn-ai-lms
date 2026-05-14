import Link from "next/link";
import { Clock, ListChecks } from "lucide-react";
import type { Quiz } from "@/lib/types";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function QuizCard({ quiz }: { quiz: Quiz }) {
  const mins = Math.ceil(quiz.timeLimit / 60);
  return (
    <Card className="rounded-card border-slate-200 shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="space-y-2 p-6">
        <h3 className="font-jakarta text-lg font-semibold text-navy-900">
          {quiz.title}
        </h3>
        <div className="flex flex-wrap gap-4 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <ListChecks className="h-4 w-4 text-indigo-500" />
            {quiz.questions.length} questions
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-slate-400" />
            {mins} min limit
          </span>
        </div>
      </CardContent>
      <CardFooter className="border-t border-slate-100 px-6 py-4">
        <Button
          asChild
          className="rounded-button bg-indigo-500 hover:bg-indigo-400"
        >
          <Link href={`/quiz/${quiz.id}`}>Start quiz</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
