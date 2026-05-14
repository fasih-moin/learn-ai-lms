import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { encodeSessionToken } from "@/lib/auth-token";
import { getAuthEntry } from "@/lib/demo-auth-registry";

const ACCESS_MS = 60 * 60 * 1000;
const REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const body = (await req.json()) as { email?: string; password?: string };
  const email = body.email?.trim();
  const password = body.password;
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const entry = getAuthEntry(email);
  if (!entry || entry.password !== password) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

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
