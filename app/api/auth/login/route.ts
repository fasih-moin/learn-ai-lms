import { NextResponse } from "next/server";
import { encodeSessionToken } from "@/lib/auth-token";
import { setAuthTokens } from "@/lib/auth-cookies";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoLogin } from "@/lib/django-auth";
import { getAuthEntry } from "@/lib/demo-auth-registry";

const ACCESS_MS = 60 * 60 * 1000;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string; password?: string };
  const email = body.email?.trim();
  const password = body.password;
  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 },
    );
  }

  if (isBackendConfigured()) {
    const result = await djangoLogin({ email, password });
    if (!result.data) {
      return NextResponse.json(
        { error: result.error ?? "Invalid email or password." },
        { status: result.status === 503 ? 503 : 401 },
      );
    }
    await setAuthTokens(result.data.access, result.data.refresh);
    return NextResponse.json({ user: result.data.user });
  }

  const entry = getAuthEntry(email);
  if (!entry || entry.password !== password) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 },
    );
  }

  const { cookies } = await import("next/headers");
  const jar = await cookies();
  jar.set("access_token", encodeSessionToken(entry.user, ACCESS_MS), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(ACCESS_MS / 1000),
  });
  jar.set("refresh_token", encodeSessionToken(entry.user, REFRESH_MS), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(REFRESH_MS / 1000),
  });

  return NextResponse.json({ user: entry.user });
}
