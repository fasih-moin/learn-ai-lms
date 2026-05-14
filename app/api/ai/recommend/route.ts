import { NextResponse } from "next/server";
import { z } from "zod";
import { claudeUserMessage } from "@/lib/claude";

const bodySchema = z.object({
  interests: z.array(z.string()).default([]),
  enrolledCourseIds: z.array(z.string()).default([]),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const { interests, enrolledCourseIds } = bodySchema.parse(json);
    const prompt = `Based on interests: ${JSON.stringify(interests)} and course ids already taken: ${JSON.stringify(enrolledCourseIds)}, recommend exactly 3 concise course topic titles (not full sentences). Return ONLY a JSON string array of 3 strings, no markdown.`;

    const text = await claudeUserMessage(prompt);
    const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
    const parsed = JSON.parse(cleaned) as unknown;
    const recommendations = Array.isArray(parsed)
      ? parsed.slice(0, 3).map((s) => String(s))
      : [];
    while (recommendations.length < 3) {
      recommendations.push("Foundations of AI Literacy");
    }
    return NextResponse.json({ recommendations: recommendations.slice(0, 3) });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Recommendations failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
