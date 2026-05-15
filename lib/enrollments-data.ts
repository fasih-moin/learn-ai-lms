import type { Enrollment } from "@/lib/types";
import { isBackendConfigured } from "@/lib/backend-config";
import { djangoFetchAuth } from "@/lib/django-auth";
import { MOCK_COURSES } from "@/lib/mock-courses";
import { MOCK_USERS } from "@/lib/mock-users";

const demoStudent = MOCK_USERS["student@learnai.dev"].user;

const DEMO_ENROLLMENTS: Enrollment[] = MOCK_COURSES.slice(0, 2).map((course, i) => ({
  id: `enr-demo-${i + 1}`,
  student: demoStudent,
  course,
  progress: i === 0 ? 42 : 78,
  enrolledAt: new Date().toISOString(),
  completedAt: null,
}));

export async function fetchMyEnrollments(): Promise<Enrollment[]> {
  if (!isBackendConfigured()) {
    return DEMO_ENROLLMENTS;
  }
  const result = await djangoFetchAuth<Enrollment[]>("/api/enrollments/me/");
  if (result.data && Array.isArray(result.data)) {
    return result.data;
  }
  return DEMO_ENROLLMENTS;
}

export async function isEnrolledInCourse(slug: string): Promise<boolean> {
  const enrollments = await fetchMyEnrollments();
  return enrollments.some((e) => e.course.slug === slug);
}
