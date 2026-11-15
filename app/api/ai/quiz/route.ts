import { z } from "zod";
import { aiRoute } from "@/lib/ai-route";
import { AiError, askClaude, parseModelJson } from "@/lib/claude";
import type { QuizQuestion } from "@/lib/types";

const bodySchema = z.object({
  content: z.string().min(1).max(60_000),
  count: z.coerce.number().int().min(1).max(10).optional().default(3),
});

const questionSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().default(""),
});

export function POST(req: Request) {
  return aiRoute(req, async (body) => {
    const { content, count } = bodySchema.parse(body);
    const text = await askClaude({
      system:
        "You write multiple-choice practice questions for learners. Reply with ONLY a " +
        "JSON array (no Markdown fences, no commentary). Each element is an object with " +
        "fields: question (string), options (array of exactly 4 distinct strings), " +
        "correctIndex (integer 0-3), explanation (one sentence). Base every question " +
        "on the provided text and vary which option is correct.",
      messages: [
        { role: "user", content: `Write ${count} questions from this text:\n\n${content}` },
      ],
      maxTokens: 4096,
    });

    const parsed = parseModelJson(text);
    const items = Array.isArray(parsed) ? parsed : [];
    const questions: QuizQuestion[] = [];
    for (const item of items) {
      // Drop malformed questions instead of padding them with placeholder options.
      const result = questionSchema.safeParse(item);
      if (result.success) {
        questions.push({ id: `q-${questions.length + 1}`, ...result.data });
      }
    }
    if (questions.length === 0) {
      throw new AiError("The AI did not return usable questions. Please try again.", 502);
    }
    return { questions: questions.slice(0, count) };
  });
}
