import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuizSession } from "@/components/student/QuizSession";
import { Button } from "@/components/ui/button";
import { fetchQuiz } from "@/lib/lms";

export const metadata: Metadata = { title: "Quiz" };

export default async function QuizPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;
  const result = await fetchQuiz(quizId);
  if (result.status === 404) notFound();

  const quiz = result.data?.quiz;
  if (!quiz || quiz.questions.length === 0) {
    return (
      <div className="mx-auto max-w-xl space-y-4 py-16 text-center">
        <h1 className="font-jakarta text-2xl font-bold text-navy-900">Quiz unavailable</h1>
        <p className="text-slate-600">
          {quiz
            ? "This quiz does not have any questions yet."
            : (result.error ?? "This quiz could not be loaded.")}
        </p>
        <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
          <Link href="/courses">Browse courses</Link>
        </Button>
      </div>
    );
  }
  return <QuizSession quiz={quiz} />;
}
