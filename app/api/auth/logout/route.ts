import { NextResponse } from "next/server";
import { clearAuthTokens, getAuthTokens } from "@/lib/auth-cookies";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoLogout } from "@/lib/django-auth";

export async function POST() {
  if (isBackendConfigured()) {
    const { access } = await getAuthTokens();
    if (access) {
      await djangoLogout(access);
    }
  }
  await clearAuthTokens();
  return NextResponse.json({ ok: true });
}
