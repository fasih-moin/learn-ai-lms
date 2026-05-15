import { notFound } from "next/navigation";
import { CourseDetailView } from "@/components/student/CourseDetailView";
import { fetchCourseBySlug } from "@/lib/courses-data";
import { isEnrolledInCourse } from "@/lib/enrollments-data";
import { getSessionUser } from "@/lib/get-session-user";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await fetchCourseBySlug(slug);
  if (!course) notFound();
  const user = await getSessionUser();
  const isEnrolled =
    user?.role === "student" ? await isEnrolledInCourse(slug) : false;
  return (
    <CourseDetailView
      course={course}
      isEnrolled={isEnrolled}
      canEnroll={user?.role === "student"}
    />
  );
}
