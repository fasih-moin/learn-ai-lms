import { cookies } from "next/headers";
import { encodeSessionToken } from "@/lib/auth-token";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  authCookieOptions,
} from "@/lib/auth-cookies";
import type { User } from "@/lib/types";

/** Demo mode only: start a signed cookie session for an in-memory user. */
export async function startDemoSession(user: User): Promise<void> {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, encodeSessionToken(user, ACCESS_MAX_AGE * 1000), {
    ...authCookieOptions,
    maxAge: ACCESS_MAX_AGE,
  });
  jar.set(REFRESH_COOKIE, encodeSessionToken(user, REFRESH_MAX_AGE * 1000), {
    ...authCookieOptions,
    maxAge: REFRESH_MAX_AGE,
  });
}

/** Parse a JSON request body without throwing on malformed input. */
export async function readJson<T>(req: Request): Promise<Partial<T>> {
  try {
    const data = (await req.json()) as unknown;
    return data && typeof data === "object" ? (data as Partial<T>) : {};
  } catch {
    return {};
  }
}
