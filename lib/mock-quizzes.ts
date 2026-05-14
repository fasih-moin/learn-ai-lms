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

export const MOCK_QUIZZES: Record<string, Quiz> = {
  "sample-check": {
    id: "sample-check",
    title: "Foundations checkpoint",
    timeLimit: 600,
    courseId: "c-1",
    questions: baseQuestions.map((q) => ({ ...q })),
  },
  "quiz-1": {
    id: "quiz-1",
    title: "Quick knowledge check",
    timeLimit: 300,
    courseId: "c-2",
    questions: baseQuestions.slice(0, 3).map((q, i) => ({
      ...q,
      id: `q1-${i}`,
    })),
  },
};

export function getQuiz(quizId: string): Quiz | undefined {
  return MOCK_QUIZZES[quizId];
}
