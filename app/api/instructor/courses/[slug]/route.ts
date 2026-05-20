import { NextResponse } from "next/server";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoFetchAuth } from "@/lib/django-auth";
import type { Course } from "@/lib/types";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { slug } = await params;
  if (!isBackendConfigured()) {
    return NextResponse.json({ error: "Backend not configured." }, { status: 503 });
  }
  const result = await djangoFetchAuth<Course>(`/api/instructor/courses/${slug}/`);
  if (!result.data) {
    return NextResponse.json(
      { error: result.error ?? "Course not found." },
      { status: result.status === 404 ? 404 : 503 },
    );
  }
  return NextResponse.json({ course: result.data });
}

export async function PATCH(req: Request, { params }: Params) {
  const { slug } = await params;
  if (!isBackendConfigured()) {
    return NextResponse.json({ error: "Backend not configured." }, { status: 503 });
  }
  const body = await req.json();
  const result = await djangoFetchAuth<Course>(`/api/instructor/courses/${slug}/`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  if (!result.data) {
    return NextResponse.json(
      { error: result.error ?? "Could not update course." },
      { status: result.status || 400 },
    );
  }
  return NextResponse.json({ course: result.data });
}

export async function DELETE(_req: Request, { params }: Params) {
  const { slug } = await params;
  if (!isBackendConfigured()) {
    return NextResponse.json({ error: "Backend not configured." }, { status: 503 });
  }
  const result = await djangoFetchAuth<void>(`/api/instructor/courses/${slug}/`, {
    method: "DELETE",
  });
  if (result.status >= 400) {
    return NextResponse.json(
      { error: result.error ?? "Could not delete course." },
      { status: result.status },
    );
  }
  return NextResponse.json({ ok: true });
}
