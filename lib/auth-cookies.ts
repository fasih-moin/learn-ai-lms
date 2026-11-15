import { cookies } from "next/headers";

export const ACCESS_COOKIE = "access_token";
export const REFRESH_COOKIE = "refresh_token";
export const ACCESS_MAX_AGE = 60 * 60; // 1 hour
export const REFRESH_MAX_AGE = 7 * 24 * 60 * 60; // 7 days

export const authCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

/**
 * Store the session cookies. Returns false when called from a Server
 * Component render, where Next.js forbids writing cookies — `middleware.ts`
 * owns token refresh for page requests, so that case is safe to ignore.
 */
export async function setAuthTokens(access: string, refresh: string): Promise<boolean> {
  try {
    const jar = await cookies();
    jar.set(ACCESS_COOKIE, access, { ...authCookieOptions, maxAge: ACCESS_MAX_AGE });
    jar.set(REFRESH_COOKIE, refresh, { ...authCookieOptions, maxAge: REFRESH_MAX_AGE });
    return true;
  } catch {
    return false;
  }
}

export async function clearAuthTokens(): Promise<boolean> {
  try {
    const jar = await cookies();
    jar.delete(ACCESS_COOKIE);
    jar.delete(REFRESH_COOKIE);
    return true;
  } catch {
    return false;
  }
}

export async function getAuthTokens(): Promise<{
  access: string | undefined;
  refresh: string | undefined;
}> {
  const jar = await cookies();
  return {
    access: jar.get(ACCESS_COOKIE)?.value,
    refresh: jar.get(REFRESH_COOKIE)?.value,
  };
}
