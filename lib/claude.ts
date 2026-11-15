import Anthropic from "@anthropic-ai/sdk";

/**
 * Model used for the study helpers. Override with ANTHROPIC_MODEL to move to
 * a different Claude model without touching code.
 */
const MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-4-5";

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

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!isAiConfigured()) {
    throw new AiError("AI features are not configured on this server.", 503);
  }
  client ??= new Anthropic({ timeout: 60_000, maxRetries: 1 });
  return client;
}

export type ChatTurn = { role: "user" | "assistant"; content: string };

/** One Claude request; returns the concatenated text of the reply. */
export async function askClaude(options: {
  system: string;
  messages: ChatTurn[];
  maxTokens?: number;
}): Promise<string> {
  const anthropic = getClient();
  let response: Anthropic.Message;
  try {
    response = await anthropic.messages.create({
      model: MODEL,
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
  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
  if (!text) {
    throw new AiError("The AI service returned an empty answer. Please try again.", 502);
  }
  return text;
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
