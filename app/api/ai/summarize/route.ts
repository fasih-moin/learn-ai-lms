import { NextResponse } from "next/server";
import { z } from "zod";
import { claudeUserMessage } from "@/lib/claude";

const bodySchema = z.object({
  content: z.string().min(1),
});

function bulletsFromText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\d.)\s]+/i, "").trim())
    .filter(Boolean)
    .slice(0, 8);
}

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const { content } = bodySchema.parse(json);
    const prompt = `Summarize this lecture content into exactly 5 concise bullet points. Use one bullet per line starting with "- ". Do not add a title or preamble.\n\n${content}`;
    const text = await claudeUserMessage(prompt);
    const lines = bulletsFromText(text);
    const summary = lines.slice(0, 5);
    if (summary.length < 5) {
      while (summary.length < 5) summary.push("—");
    }
    return NextResponse.json({ summary: summary.slice(0, 5) });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Summary failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
