import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiError } from "@/lib/ai";
import { getSessionUser } from "@/lib/get-session-user";
import type { User } from "@/lib/types";

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 20;
const hits = new Map<string, number[]>();

/** Per-user sliding window. In-memory: fine for one server process. */
function rateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(userId, recent);
    return true;
  }
  recent.push(now);
  hits.set(userId, recent);
  return false;
}

/**
 * Shared wrapper for `/api/ai/*`: requires a signed-in user (every call uses
 * the server's API key and quota), rate-limits, and turns failures into JSON errors.
 */
export async function aiRoute(
  req: Request,
  handler: (body: unknown, user: User) => Promise<unknown>,
): Promise<NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Log in to use AI features." }, { status: 401 });
  }
  if (rateLimited(user.id)) {
    return NextResponse.json(
      { error: "You are sending AI requests too quickly. Try again in a minute." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    return NextResponse.json(await handler(body, user));
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }
    if (error instanceof AiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("AI route failed:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
