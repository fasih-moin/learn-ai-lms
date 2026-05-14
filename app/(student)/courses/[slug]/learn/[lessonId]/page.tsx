import { notFound } from "next/navigation";
import { MOCK_COURSES, DEMO_LESSON_MARKDOWN } from "@/lib/mock-courses";
import { LessonWorkspace } from "@/components/student/LessonWorkspace";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;
  const course = MOCK_COURSES.find((c) => c.slug === slug);
  const lesson = course?.lessons.find((l) => l.id === lessonId);
  if (!course || !lesson) notFound();
  return (
    <LessonWorkspace
      course={course}
      lesson={lesson}
      lessonContent={DEMO_LESSON_MARKDOWN}
    />
  );
}
