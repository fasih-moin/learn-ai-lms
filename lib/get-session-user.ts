import { cookies } from "next/headers";
import { decodeSessionToken } from "@/lib/auth-token";
import type { User } from "@/lib/types";

export async function getSessionUser(): Promise<User | null> {
  const jar = await cookies();
  const access = jar.get("access_token")?.value;
  if (!access) return null;
  return decodeSessionToken(access);
}
