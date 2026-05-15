import { cookies } from "next/headers";
import { decodeSessionToken } from "@/lib/auth-token";
import { isBackendConfigured } from "@/lib/backend-config";
import { resolveSessionUser } from "@/lib/django-auth";
import type { User } from "@/lib/types";

export async function getSessionUser(): Promise<User | null> {
  if (isBackendConfigured()) {
    const { user } = await resolveSessionUser();
    return user;
  }

  const jar = await cookies();
  const access = jar.get("access_token")?.value;
  if (!access) return null;
  return decodeSessionToken(access);
}
