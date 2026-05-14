import type { User } from "@/lib/types";

type TokenPayload = {
  user: User;
  exp: number;
};

export function encodeSessionToken(user: User, ttlMs: number): string {
  const payload: TokenPayload = {
    user,
    exp: Date.now() + ttlMs,
  };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeSessionToken(token: string): User | null {
  try {
    const raw = Buffer.from(token, "base64url").toString("utf8");
    const data = JSON.parse(raw) as TokenPayload;
    if (!data?.user?.id || typeof data.exp !== "number") return null;
    if (data.exp < Date.now()) return null;
    return data.user;
  } catch {
    return null;
  }
}
