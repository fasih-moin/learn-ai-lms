import { NextResponse } from "next/server";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoFetchAuth } from "@/lib/django-auth";
import type { Course, Enrollment } from "@/lib/types";

type CompletePayload = {
  enrollment: Enrollment;
  course: Course;
};

export async function POST(req: Request) {
  if (!isBackendConfigured()) {
    return NextResponse.json(
      { error: "Backend not configured." },
      { status: 503 },
    );
  }
  const body = (await req.json()) as {
    courseSlug?: string;
    lessonId?: string;
  };
  const courseSlug = body.courseSlug?.trim();
  const lessonId = body.lessonId?.trim();
  if (!courseSlug || !lessonId) {
    return NextResponse.json(
      { error: "courseSlug and lessonId are required." },
      { status: 400 },
    );
  }

  const result = await djangoFetchAuth<CompletePayload>(
    `/api/courses/${courseSlug}/lessons/${lessonId}/complete/`,
    { method: "POST" },
  );
  if (!result.data) {
    return NextResponse.json(
      { error: result.error ?? "Could not mark lesson complete." },
      { status: result.status || 400 },
    );
  }
  return NextResponse.json(result.data);
}
