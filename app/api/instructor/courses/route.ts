import { NextResponse } from "next/server";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoFetchAuth } from "@/lib/django-auth";
import type { Course } from "@/lib/types";

export async function GET() {
  if (!isBackendConfigured()) {
    return NextResponse.json({ courses: [] });
  }
  const result = await djangoFetchAuth<Course[]>("/api/instructor/courses/");
  if (!result.data) {
    return NextResponse.json(
      { error: result.error ?? "Failed to load courses." },
      { status: result.status === 401 ? 401 : 503 },
    );
  }
  return NextResponse.json({ courses: result.data });
}

export async function POST(req: Request) {
  if (!isBackendConfigured()) {
    return NextResponse.json({ error: "Backend not configured." }, { status: 503 });
  }
  const body = await req.json();
  const result = await djangoFetchAuth<Course>("/api/instructor/courses/", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!result.data) {
    return NextResponse.json(
      { error: result.error ?? "Could not create course." },
      { status: result.status || 400 },
    );
  }
  return NextResponse.json({ course: result.data }, { status: 201 });
}
