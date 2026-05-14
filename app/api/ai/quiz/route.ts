import { NextResponse } from "next/server";
import { z } from "zod";
import { claudeUserMessage } from "@/lib/claude";
import type { QuizQuestion } from "@/lib/types";

const bodySchema = z.object({
  content: z.string().min(1),
  count: z.coerce.number().int().min(1).max(10).optional().default(3),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const { content, count } = bodySchema.parse(json);
    const prompt = `Generate ${count} multiple choice questions from this content. Return ONLY valid JSON (no markdown fences) as an array of objects with fields: question (string), options (array of exactly 4 strings), correctIndex (0-3 integer), explanation (string).\n\nContent:\n${content}`;

    const text = await claudeUserMessage(prompt);
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
    const parsed = JSON.parse(cleaned) as unknown;
    if (!Array.isArray(parsed)) {
      throw new Error("Model did not return a JSON array.");
    }

    const questions: QuizQuestion[] = parsed.slice(0, count).map((q, i) => {
      const item = q as Record<string, unknown>;
      const options = Array.isArray(item.options)
        ? (item.options as string[]).slice(0, 4)
        : [];
      while (options.length < 4) options.push("Option");
      const correctIndex =
        typeof item.correctIndex === "number" &&
        item.correctIndex >= 0 &&
        item.correctIndex < 4
          ? item.correctIndex
          : 0;
      return {
        id: `q-${i + 1}`,
        question: String(item.question ?? ""),
        options,
        correctIndex,
        explanation: String(item.explanation ?? ""),
      };
    });

    return NextResponse.json({ questions });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Quiz generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
