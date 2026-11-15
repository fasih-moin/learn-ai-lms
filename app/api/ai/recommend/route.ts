import { z } from "zod";
import { aiRoute } from "@/lib/ai-route";
import { askClaude, isAiConfigured, parseModelJson } from "@/lib/claude";

const bodySchema = z.object({
  /** Titles of courses the learner already takes. */
  enrolled: z.array(z.string().max(200)).max(50).default([]),
  /** Catalog courses that could be suggested next. */
  catalog: z
    .array(z.object({ title: z.string().max(200), category: z.string().max(120) }))
    .max(50)
    .default([]),
});

export function POST(req: Request) {
  return aiRoute(req, async (body) => {
    const { enrolled, catalog } = bodySchema.parse(body);
    if (!isAiConfigured()) {
      return { recommendations: [], source: "fallback" };
    }
    const text = await askClaude({
      system:
        "You suggest study topics to learners on an AI-skills platform. Reply with ONLY " +
        "a JSON array of exactly 3 short topic names (2-4 words each), no Markdown.",
      messages: [
        {
          role: "user",
          content:
            `Courses I am taking: ${JSON.stringify(enrolled)}\n` +
            `Other courses available: ${JSON.stringify(catalog)}\n` +
            "Which 3 topics should I explore next?",
        },
      ],
      maxTokens: 256,
    });
    const parsed = parseModelJson(text);
    const recommendations = Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === "string").slice(0, 3)
      : [];
    return { recommendations, source: "ai" };
  });
}
