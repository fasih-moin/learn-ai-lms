import type { Course } from "@/lib/types";
import { getBackendBaseUrl, isBackendConfigured } from "@/lib/backend-config";
import { djangoFetchAuth } from "@/lib/django-auth";
import { getAuthTokens } from "@/lib/auth-cookies";
import { MOCK_COURSES } from "@/lib/mock-courses";

async function fetchFromDjango<T>(
  path: string,
  accessToken?: string,
): Promise<T | null> {
  const base = getBackendBaseUrl();
  if (!base) return null;
  try {
    const headers: HeadersInit = {};
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    const res = await fetch(`${base}${path}`, {
      cache: "no-store",
      headers,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchPublishedCourses(): Promise<Course[]> {
  const data = await fetchFromDjango<Course[]>("/api/courses/");
  if (data && Array.isArray(data) && data.length > 0) {
    return data;
  }
  if (data && Array.isArray(data)) {
    return data;
  }
  return MOCK_COURSES.filter((c) => c.status === "published");
}

export async function fetchCourseBySlug(slug: string): Promise<Course | null> {
  if (isBackendConfigured()) {
    const { access } = await getAuthTokens();
    if (access) {
      const authed = await djangoFetchAuth<Course>(`/api/courses/${slug}/`);
      if (authed.data) return authed.data;
    }
  }

  const course = await fetchFromDjango<Course>(`/api/courses/${slug}/`);
  if (course) return course;
  return MOCK_COURSES.find((c) => c.slug === slug) ?? null;
}
