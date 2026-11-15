import { NextResponse } from "next/server";
import { setAuthTokens } from "@/lib/auth-cookies";
import { isBackendConfigured } from "@/lib/backend-config";
import { getAuthEntry } from "@/lib/demo-auth-registry";
import { readJson, startDemoSession } from "@/lib/demo-session";
import { djangoLogin } from "@/lib/django-auth";

export async function POST(req: Request) {
  const body = await readJson<{ email: string; password: string }>(req);
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 },
    );
  }

  if (isBackendConfigured()) {
    const result = await djangoLogin({ email, password });
    if (!result.data) {
      const status = result.status === 503 || result.status === 429 ? result.status : 401;
      return NextResponse.json(
        { error: result.error ?? "Invalid email or password." },
        { status },
      );
    }
    await setAuthTokens(result.data.access, result.data.refresh);
    return NextResponse.json({ user: result.data.user });
  }

  const entry = getAuthEntry(email);
  if (!entry || entry.password !== password) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }
  await startDemoSession(entry.user);
  return NextResponse.json({ user: entry.user });
}
