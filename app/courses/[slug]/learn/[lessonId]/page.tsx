import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonWorkspace } from "@/components/student/LessonWorkspace";
import { getSessionUser } from "@/lib/get-session-user";
import { fetchCourseBySlug } from "@/lib/lms";

type Props = { params: Promise<{ slug: string; lessonId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const course = await fetchCourseBySlug(slug);
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  return { title: lesson ? `${lesson.title} · ${course!.title}` : "Lesson not found" };
}

export default async function LessonPage({ params }: Props) {
  const { slug, lessonId } = await params;
  const [course, user] = await Promise.all([fetchCourseBySlug(slug), getSessionUser()]);
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  if (!course || !lesson) notFound();

  // Staff who can open this course unlocked (owner / admin) get notes and discussion too.
  const isStaffWithAccess =
    !!user && user.role !== "student" && course.lessons.every((l) => !l.isLocked);

  return (
    <LessonWorkspace
      course={course}
      lesson={lesson}
      isSignedIn={!!user}
      canParticipate={Boolean(course.isEnrolled) || isStaffWithAccess}
    />
  );
}
