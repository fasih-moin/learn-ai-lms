import { NextResponse } from "next/server";
import { clearAuthTokens, getAuthTokens } from "@/lib/auth-cookies";
import { getSessionUser } from "@/lib/get-session-user";

export async function GET() {
  const { access, refresh } = await getAuthTokens();
  if (!access && !refresh) {
    return NextResponse.json({ user: null });
  }
  const user = await getSessionUser();
  if (!user) {
    await clearAuthTokens();
  }
  return NextResponse.json({ user });
}
