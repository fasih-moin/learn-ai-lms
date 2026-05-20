import type { Course } from "@/lib/types";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoFetchAuth } from "@/lib/django-auth";
import { MOCK_COURSES } from "@/lib/mock-courses";

export async function fetchInstructorCourses(): Promise<Course[]> {
  if (!isBackendConfigured()) {
    return MOCK_COURSES.slice(0, 5);
  }
  const result = await djangoFetchAuth<Course[]>("/api/instructor/courses/");
  if (result.data && Array.isArray(result.data)) {
    return result.data;
  }
  return MOCK_COURSES.slice(0, 5);
}

export async function fetchInstructorCourseBySlug(slug: string): Promise<Course | null> {
  if (!isBackendConfigured()) {
    return MOCK_COURSES.find((c) => c.slug === slug) ?? null;
  }
  const result = await djangoFetchAuth<Course>(`/api/instructor/courses/${slug}/`);
  if (result.data) return result.data;
  return MOCK_COURSES.find((c) => c.slug === slug) ?? null;
}
