import { cache } from "react";
import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/auth-cookies";
import { decodeSessionToken } from "@/lib/auth-token";
import { isBackendConfigured } from "@/lib/backend-config";
import { resolveSessionUser } from "@/lib/django-auth";
import type { User } from "@/lib/types";

/**
 * Current signed-in user, or null. Memoised per request so nested layouts
 * and pages share one lookup.
 */
export const getSessionUser = cache(async (): Promise<User | null> => {
  if (isBackendConfigured()) {
    const { user } = await resolveSessionUser();
    return user;
  }
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  return access ? decodeSessionToken(access) : null;
});
