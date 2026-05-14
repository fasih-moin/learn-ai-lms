import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { decodeSessionToken } from "@/lib/auth-token";

export async function GET() {
  const jar = await cookies();
  const access = jar.get("access_token")?.value;
  if (!access) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  const user = decodeSessionToken(access);
  if (!user) {
    jar.delete("access_token");
    jar.delete("refresh_token");
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({ user });
}
