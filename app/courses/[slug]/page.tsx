import { notFound } from "next/navigation";
import { MOCK_COURSES } from "@/lib/mock-courses";
import { CourseDetailView } from "@/components/student/CourseDetailView";

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = MOCK_COURSES.find((c) => c.slug === slug);
  if (!course) notFound();
  return <CourseDetailView course={course} />;
}
