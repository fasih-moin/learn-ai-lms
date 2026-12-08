/**
 * Server-side data access for pages and route handlers.
 *
 * `lmsFetch` talks to Django with the visitor's session, or to the in-memory
 * demo backend when no API URL is configured. Everything else in this file is
 * a thin typed wrapper around it.
 */
import { cookies } from "next/headers";
import { decodeSessionToken } from "@/lib/auth-token";
import { ACCESS_COOKIE } from "@/lib/auth-cookies";
import { isBackendConfigured } from "@/lib/backend-config";
import { demoRequest } from "@/lib/demo-backend";
import { djangoFetchAuth, type DjangoResult } from "@/lib/django-auth";
import type {
  AdminStats,
  AdminUser,
  Certificate,
  Course,
  Enrollment,
  FlaggedItem,
  InstructorApplication,
  InstructorLesson,
  InstructorStats,
  Quiz,
  StudentDashboardData,
  User,
} from "@/lib/types";

async function demoUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(ACCESS_COOKIE)?.value;
  return token ? decodeSessionToken(token) : null;
}

/**
 * @param path Django path starting with `/api/`, e.g. `/api/courses/`.
 * @param options.requireAuth default true; pass false for public endpoints
 *        that personalise when a session exists.
 */
export async function lmsFetch<T>(
  path: string,
  init?: { method?: string; body?: unknown },
  options: { requireAuth?: boolean } = {},
): Promise<DjangoResult<T>> {
  const method = init?.method ?? "GET";
  if (!isBackendConfigured()) {
    return demoRequest(method, path, init?.body, await demoUser()) as DjangoResult<T>;
  }
  return djangoFetchAuth<T>(
    path,
    {
      method,
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    },
    options,
  );
}

const PUBLIC = { requireAuth: false };

export async function fetchPublishedCourses(query?: string): Promise<Course[]> {
  const qs = query ? `?q=${encodeURIComponent(query)}` : "";
  const result = await lmsFetch<Course[]>(`/api/courses/${qs}`, undefined, PUBLIC);
  return Array.isArray(result.data) ? result.data : [];
}

export async function fetchCourseBySlug(slug: string): Promise<Course | null> {
  const result = await lmsFetch<Course>(
    `/api/courses/${encodeURIComponent(slug)}/`,
    undefined,
    PUBLIC,
  );
  return result.data;
}

export async function fetchMyEnrollments(): Promise<Enrollment[]> {
  const result = await lmsFetch<Enrollment[]>("/api/enrollments/me/");
  return Array.isArray(result.data) ? result.data : [];
}

export async function fetchStudentDashboard(): Promise<StudentDashboardData | null> {
  return (await lmsFetch<StudentDashboardData>("/api/student/dashboard/")).data;
}

export async function fetchQuiz(quizId: string): Promise<DjangoResult<{ quiz: Quiz }>> {
  return lmsFetch<{ quiz: Quiz }>(`/api/quizzes/${encodeURIComponent(quizId)}/`);
}

export async function fetchMyCertificates(): Promise<Certificate[]> {
  const result = await lmsFetch<{ certificates: Certificate[] }>("/api/certificates/me/");
  return result.data?.certificates ?? [];
}

export async function fetchCertificate(code: string): Promise<Certificate | null> {
  const result = await lmsFetch<{ certificate: Certificate }>(
    `/api/certificates/${encodeURIComponent(code)}/`,
    undefined,
    PUBLIC,
  );
  return result.data?.certificate ?? null;
}

/** Null when the API failed (as opposed to an empty list). */
export async function fetchInstructorCourses(): Promise<Course[] | null> {
  const result = await lmsFetch<Course[]>("/api/instructor/courses/");
  return Array.isArray(result.data) ? result.data : null;
}

/** Full result so callers can tell "not found" (404) from "API down". */
export async function fetchInstructorCourseBySlug(slug: string): Promise<DjangoResult<Course>> {
  return lmsFetch<Course>(`/api/instructor/courses/${encodeURIComponent(slug)}/`);
}

export async function fetchInstructorLessons(slug: string): Promise<InstructorLesson[] | null> {
  const result = await lmsFetch<{ lessons: InstructorLesson[] }>(
    `/api/instructor/courses/${encodeURIComponent(slug)}/lessons/`,
  );
  return result.data?.lessons ?? null;
}

export async function fetchInstructorQuizzes(slug: string): Promise<Quiz[] | null> {
  const result = await lmsFetch<{ quizzes: Quiz[] }>(
    `/api/instructor/courses/${encodeURIComponent(slug)}/quizzes/`,
  );
  return result.data?.quizzes ?? null;
}

export async function fetchInstructorStats(): Promise<InstructorStats | null> {
  return (await lmsFetch<InstructorStats>("/api/instructor/stats/")).data;
}

export async function fetchAdminStats(): Promise<AdminStats | null> {
  return (await lmsFetch<AdminStats>("/api/admin/stats/")).data;
}

export async function fetchAdminUsers(): Promise<{ users: AdminUser[]; total: number } | null> {
  return (await lmsFetch<{ users: AdminUser[]; total: number }>("/api/admin/users/")).data;
}

export async function fetchAdminApplications(): Promise<InstructorApplication[] | null> {
  const result = await lmsFetch<{ applications: InstructorApplication[] }>(
    "/api/admin/instructor-applications/?status=pending",
  );
  return result.data?.applications ?? null;
}

export async function fetchAdminFlags(): Promise<FlaggedItem[] | null> {
  return (await lmsFetch<{ flags: FlaggedItem[] }>("/api/admin/flags/")).data?.flags ?? null;
}
