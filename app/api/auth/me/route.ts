import { NextResponse } from "next/server";
import { decodeSessionToken } from "@/lib/auth-token";
import { clearAuthTokens, getAuthTokens } from "@/lib/auth-cookies";
import { isBackendConfigured } from "@/lib/backend-config";
import { resolveSessionUser } from "@/lib/django-auth";

export async function GET() {
  if (isBackendConfigured()) {
    const { access } = await getAuthTokens();
    if (!access) {
      return NextResponse.json({ user: null });
    }
    const { user } = await resolveSessionUser();
    if (!user) {
      await clearAuthTokens();
      return NextResponse.json({ user: null });
    }
    return NextResponse.json({ user });
  }

  const { cookies } = await import("next/headers");
  const jar = await cookies();
  const access = jar.get("access_token")?.value;
  if (!access) {
    return NextResponse.json({ user: null });
  }
  const user = decodeSessionToken(access);
  if (!user) {
    jar.delete("access_token");
    jar.delete("refresh_token");
    return NextResponse.json({ user: null });
  }
  return NextResponse.json({ user });
}
