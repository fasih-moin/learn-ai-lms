import { NextResponse } from "next/server";

/** Placeholder for future NextAuth wiring; session uses cookie JWT via `/api/auth/login`. */
export function GET() {
  return NextResponse.json(
    {
      message:
        "NextAuth is not enabled. Use POST /api/auth/login with httpOnly cookies.",
    },
    { status: 404 },
  );
}

export const POST = GET;
