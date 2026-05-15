import { cookies } from "next/headers";

const ACCESS_MAX_AGE = 60 * 60; // 1 hour
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60; // 7 days

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
};

export async function setAuthTokens(access: string, refresh: string) {
  const jar = await cookies();
  jar.set("access_token", access, {
    ...cookieOptions,
    maxAge: ACCESS_MAX_AGE,
  });
  jar.set("refresh_token", refresh, {
    ...cookieOptions,
    maxAge: REFRESH_MAX_AGE,
  });
}

export async function clearAuthTokens() {
  const jar = await cookies();
  jar.delete("access_token");
  jar.delete("refresh_token");
}

export async function getAuthTokens(): Promise<{
  access: string | undefined;
  refresh: string | undefined;
}> {
  const jar = await cookies();
  return {
    access: jar.get("access_token")?.value,
    refresh: jar.get("refresh_token")?.value,
  };
}
