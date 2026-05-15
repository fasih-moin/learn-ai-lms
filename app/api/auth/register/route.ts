import { NextResponse } from "next/server";
import { encodeSessionToken } from "@/lib/auth-token";
import { setAuthTokens } from "@/lib/auth-cookies";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoRegister } from "@/lib/django-auth";
import { registerDemoUser } from "@/lib/demo-auth-registry";

const ACCESS_MS = 60 * 60 * 1000;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const body = (await req.json()) as {
    name?: string;
    email?: string;
    password?: string;
  };
  const name = body.name?.trim();
  const email = body.email?.trim();
  const password = body.password;
  if (!name || !email || !password) {
    return NextResponse.json({ error: "All fields are required." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 },
    );
  }

  if (isBackendConfigured()) {
    const result = await djangoRegister({ name, email, password });
    if (!result.data) {
      const status = result.status === 409 ? 409 : result.status === 503 ? 503 : 400;
      return NextResponse.json(
        { error: result.error ?? "Registration failed." },
        { status },
      );
    }
    await setAuthTokens(result.data.access, result.data.refresh);
    return NextResponse.json({ user: result.data.user }, { status: 201 });
  }

  let user;
  try {
    user = registerDemoUser(email, password, name);
  } catch {
    return NextResponse.json({ error: "Email already registered." }, { status: 409 });
  }

  const { cookies } = await import("next/headers");
  const jar = await cookies();
  jar.set("access_token", encodeSessionToken(user, ACCESS_MS), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(ACCESS_MS / 1000),
  });
  jar.set("refresh_token", encodeSessionToken(user, REFRESH_MS), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(REFRESH_MS / 1000),
  });

  return NextResponse.json({ user });
}
