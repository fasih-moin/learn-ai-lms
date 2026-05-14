import { notFound } from "next/navigation";
import { getQuiz } from "@/lib/mock-quizzes";
import { QuizSession } from "@/components/student/QuizSession";

export default async function QuizPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;
  const quiz = getQuiz(quizId);
  if (!quiz) notFound();
  return <QuizSession quiz={quiz} />;
}
