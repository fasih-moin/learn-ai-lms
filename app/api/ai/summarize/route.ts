import { z } from "zod";
import { aiRoute } from "@/lib/ai-route";
import { askClaude, isAiConfigured } from "@/lib/claude";

const bodySchema = z.object({
  content: z.string().min(1).max(60_000),
});

function bulletsFromText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

/** No API key: pull the lesson's own bullet points / first sentences. */
function extractiveSummary(content: string): string[] {
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  const bullets = lines
    .filter((l) => /^(?:[-*•]|\d+[.)])\s+/.test(l))
    .map((l) => l.replace(/^(?:[-*•]|\d+[.)])\s+/, ""));
  if (bullets.length >= 3) return bullets.slice(0, 5);
  const sentences = lines
    .filter((l) => l && !l.startsWith("#"))
    .join(" ")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.length > 20);
  return [...bullets, ...sentences].slice(0, 5);
}

export function POST(req: Request) {
  return aiRoute(req, async (body) => {
    const { content } = bodySchema.parse(body);
    if (!isAiConfigured()) {
      return { summary: extractiveSummary(content), source: "fallback" };
    }
    const text = await askClaude({
      system:
        "You write study summaries for learners. Reply with exactly 5 concise bullet " +
        'points, one per line, each starting with "- ". No title and no preamble. ' +
        "Use only information from the lesson text.",
      messages: [{ role: "user", content: `Lesson text:\n\n${content}` }],
      maxTokens: 1024,
    });
    return { summary: bulletsFromText(text).slice(0, 5), source: "ai" };
  });
}
