import { NextResponse } from "next/server";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoFetchAuth } from "@/lib/django-auth";
import type { Enrollment } from "@/lib/types";

export async function GET() {
  if (!isBackendConfigured()) {
    return NextResponse.json({ enrollments: [] });
  }
  const result = await djangoFetchAuth<Enrollment[]>("/api/enrollments/me/");
  if (!result.data) {
    return NextResponse.json(
      { error: result.error ?? "Failed to load enrollments." },
      { status: result.status === 401 ? 401 : 503 },
    );
  }
  return NextResponse.json({ enrollments: result.data });
}

export async function POST(req: Request) {
  if (!isBackendConfigured()) {
    return NextResponse.json(
      { error: "Backend not configured." },
      { status: 503 },
    );
  }
  const body = (await req.json()) as { courseSlug?: string };
  const courseSlug = body.courseSlug?.trim();
  if (!courseSlug) {
    return NextResponse.json({ error: "courseSlug is required." }, { status: 400 });
  }

  const result = await djangoFetchAuth<Enrollment>("/api/enrollments/", {
    method: "POST",
    body: JSON.stringify({ courseSlug }),
  });
  if (!result.data) {
    return NextResponse.json(
      { error: result.error ?? "Enrollment failed." },
      { status: result.status || 400 },
    );
  }
  return NextResponse.json({ enrollment: result.data });
}
