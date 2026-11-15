import type { Quiz, QuizQuestion } from "@/lib/types";

const baseQuestions: QuizQuestion[] = [
  {
    id: "sq-1",
    question: "What is the primary purpose of scaled dot-product attention?",
    options: [
      "To compress embeddings into fewer dimensions",
      "To weigh how much each position should attend to every other position",
      "To normalize gradients during backpropagation",
      "To replace recurrent layers entirely in RNNs",
    ],
    correctIndex: 1,
    explanation:
      "Attention scores relate queries to keys so each position can focus on relevant context.",
  },
  {
    id: "sq-2",
    question: "Which metric is most appropriate for comparing ranked retrieval lists?",
    options: ["F1 score", "NDCG", "Mean squared error", "AUC-PR"],
    correctIndex: 1,
    explanation:
      "NDCG rewards placing highly relevant items higher in the ranked list.",
  },
  {
    id: "sq-3",
    question: "In a transformer block, layer normalization is typically applied:",
    options: [
      "Only after the final softmax",
      "Before each sub-layer and with residual connections around sub-layers",
      "Only to the positional encodings",
      "Instead of dropout during inference",
    ],
    correctIndex: 1,
    explanation:
      "Pre-norm (or post-norm) variants stabilize training; residuals preserve signal flow.",
  },
  {
    id: "sq-4",
    question: "A good prompt for few-shot classification should:",
    options: [
      "Always exceed 4k tokens for best accuracy",
      "Include clear instructions and representative labeled examples",
      "Never include labels in the prompt",
      "Use only uppercase tokens",
    ],
    correctIndex: 1,
    explanation:
      "Instructions plus a small set of high-quality examples anchor model behavior.",
  },
];

function quiz(
  id: string,
  title: string,
  timeLimit: number,
  course: { id: string; slug: string; title: string },
  questions: QuizQuestion[],
): Quiz {
  return {
    id,
    title,
    timeLimit,
    passPercent: 70,
    isPublished: true,
    questionCount: questions.length,
    courseId: course.id,
    courseSlug: course.slug,
    courseTitle: course.title,
    bestScore: null,
    questions,
  };
}

/** Demo-mode quizzes (answer key included; the demo backend strips it). */
export const MOCK_QUIZZES: Record<string, Quiz> = {
  "sample-check": quiz(
    "sample-check",
    "Foundations checkpoint",
    600,
    { id: "c-1", slug: "generative-ai-bootcamp", title: "Generative AI Bootcamp" },
    baseQuestions.map((q) => ({ ...q })),
  ),
  "quiz-1": quiz(
    "quiz-1",
    "Quick knowledge check",
    300,
    { id: "c-2", slug: "ml-foundations", title: "Machine Learning Foundations" },
    baseQuestions.slice(0, 3).map((q, i) => ({ ...q, id: `q1-${i}` })),
  ),
};

export function getQuiz(quizId: string): Quiz | undefined {
  return MOCK_QUIZZES[quizId];
}
