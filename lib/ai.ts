import Anthropic from "@anthropic-ai/sdk";

/**
 * AI provider for the study helpers, chosen by which key the server has:
 *
 * - `ANTHROPIC_API_KEY` set: Claude (`ANTHROPIC_MODEL`, default claude-haiku-4-5).
 * - otherwise `GEMINI_API_KEY` set: Google Gemini (`GEMINI_MODEL`, default
 *   gemini-3.5-flash-lite), which has a free tier.
 * - neither: AI features report that they are unavailable.
 */
const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-4-5";
// Flash-Lite answers in a few seconds and doesn't spend the output budget on
// hidden reasoning. Thinking models (e.g. gemini-3.5-flash) count their
// thoughts against maxTokens, so short replies can come back empty with them.
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const TIMEOUT_MS = 60_000;

/** An AI failure with a message that is safe to show to the user. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AiError";
  }
}

type Provider = "anthropic" | "gemini";

function provider(): Provider | null {
  if (process.env.ANTHROPIC_API_KEY?.trim()) return "anthropic";
  if (process.env.GEMINI_API_KEY?.trim()) return "gemini";
  return null;
}

export function isAiConfigured(): boolean {
  return provider() !== null;
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

type AskOptions = {
  system: string;
  messages: ChatTurn[];
  maxTokens?: number;
};

/** One model request; returns the text of the reply. */
export async function askAi(options: AskOptions): Promise<string> {
  const which = provider();
  if (!which) {
    throw new AiError("AI features are not configured on this server.", 503);
  }
  const text = (which === "anthropic" ? await askClaude(options) : await askGemini(options)).trim();
  if (!text) {
    throw new AiError("The AI service returned an empty answer. Please try again.", 502);
  }
  return text;
}

// ------------------------------------------------------------------ Claude

let anthropicClient: Anthropic | null = null;

async function askClaude(options: AskOptions): Promise<string> {
  anthropicClient ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
  let response: Anthropic.Message;
  try {
    response = await anthropicClient.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: options.maxTokens ?? 2048,
      system: options.system,
      messages: options.messages,
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Claude API rejected the configured ANTHROPIC_API_KEY.");
      throw new AiError("AI features are not configured correctly on this server.", 503);
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new AiError("The AI service is busy. Please try again in a moment.", 429);
    }
    if (error instanceof Anthropic.APIConnectionError) {
      throw new AiError("Could not reach the AI service. Please try again.", 503);
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Claude API error ${error.status}: ${error.message}`);
      throw new AiError("The AI service returned an error. Please try again.", 502);
    }
    throw error;
  }

  if (response.stop_reason === "refusal") {
    throw new AiError("The assistant could not help with that request.", 422);
  }
  return response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");
}

// ------------------------------------------------------------------ Gemini

type GeminiPart = { text?: string; thought?: boolean };
type GeminiResponse = {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

const GEMINI_BLOCKED = new Set([
  "SAFETY",
  "RECITATION",
  "BLOCKLIST",
  "PROHIBITED_CONTENT",
  "SPII",
]);

async function askGemini(options: AskOptions): Promise<string> {
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/" +
    `${encodeURIComponent(GEMINI_MODEL)}:generateContent`;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: options.system }] },
    contents: options.messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    generationConfig: { maxOutputTokens: options.maxTokens ?? 2048 },
  });

  // Gemini's free tier answers 503 "high demand" during spikes; one retry
  // after a short pause gets most requests through.
  let res: Response | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await new Promise((r) => setTimeout(r, 1500));
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY!.trim(),
        },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch {
      res = null; // network error or timeout
      continue;
    }
    if (res.status !== 503) break;
  }

  if (!res) {
    throw new AiError("Could not reach the AI service. Please try again.", 503);
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    if (res.status === 429 || res.status === 503) {
      throw new AiError("The AI service is busy. Please try again in a moment.", 429);
    }
    if (res.status === 401 || res.status === 403 || /API_KEY_INVALID/.test(detail)) {
      console.error("Gemini API rejected the configured GEMINI_API_KEY.");
      throw new AiError("AI features are not configured correctly on this server.", 503);
    }
    console.error(`Gemini API error ${res.status}: ${detail}`);
    throw new AiError("The AI service returned an error. Please try again.", 502);
  }

  const data = (await res.json()) as GeminiResponse;
  const candidate = data.candidates?.[0];
  if (data.promptFeedback?.blockReason || GEMINI_BLOCKED.has(candidate?.finishReason ?? "")) {
    throw new AiError("The assistant could not help with that request.", 422);
  }
  return (candidate?.content?.parts ?? [])
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("");
}

/** Parse JSON from a model reply, tolerating Markdown code fences. */
export function parseModelJson(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    // Fall back to the outermost JSON array/object embedded in prose.
    const match = cleaned.match(/[[{][\s\S]*[\]}]/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        /* fall through */
      }
    }
    throw new AiError("The AI reply was not in the expected format. Please try again.", 502);
  }
}
