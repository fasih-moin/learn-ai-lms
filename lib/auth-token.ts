import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import type { User } from "@/lib/types";

/**
 * Demo-mode session tokens (used only when no Django API is configured).
 * Signed so a visitor cannot hand-craft an admin cookie.
 */
type TokenPayload = {
  user: User;
  exp: number;
};

// A stable secret keeps demo sessions alive across restarts. Without one,
// production gets a random per-process key and dev gets a fixed fallback.
const SECRET =
  process.env.DEMO_SESSION_SECRET ||
  (process.env.NODE_ENV === "production"
    ? randomBytes(32).toString("hex")
    : "learnai-dev-demo-secret");

function sign(body: string): string {
  return createHmac("sha256", SECRET).update(body).digest("base64url");
}

export function encodeSessionToken(user: User, ttlMs: number): string {
  const payload: TokenPayload = { user, exp: Date.now() + ttlMs };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSessionToken(token: string): User | null {
  try {
    const [body, signature] = token.split(".");
    if (!body || !signature) return null;
    const expected = Buffer.from(sign(body));
    const given = Buffer.from(signature);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      return null;
    }
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
    if (!data?.user?.id || typeof data.exp !== "number") return null;
    if (data.exp < Date.now()) return null;
    return data.user;
  } catch {
    return null;
  }
}
