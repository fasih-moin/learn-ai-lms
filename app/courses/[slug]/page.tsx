import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CourseDetailView } from "@/components/student/CourseDetailView";
import { getSessionUser } from "@/lib/get-session-user";
import { fetchCourseBySlug } from "@/lib/lms";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await fetchCourseBySlug(slug);
  return course
    ? { title: course.title, description: course.description.slice(0, 160) }
    : { title: "Course not found" };
}

export default async function CourseDetailPage({ params }: Props) {
  const { slug } = await params;
  const [course, user] = await Promise.all([fetchCourseBySlug(slug), getSessionUser()]);
  if (!course) notFound();
  return <CourseDetailView course={course} viewerRole={user?.role ?? null} />;
}
