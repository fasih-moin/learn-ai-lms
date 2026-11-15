import { NextResponse } from "next/server";
import { setAuthTokens } from "@/lib/auth-cookies";
import { isBackendConfigured } from "@/lib/backend-config";
import { registerDemoUser } from "@/lib/demo-auth-registry";
import { readJson, startDemoSession } from "@/lib/demo-session";
import { djangoRegister } from "@/lib/django-auth";

export async function POST(req: Request) {
  const body = await readJson<{ name: string; email: string; password: string }>(req);
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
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
      const status = result.status === 503 || result.status === 429 ? result.status : 400;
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
  await startDemoSession(user);
  return NextResponse.json({ user }, { status: 201 });
}
