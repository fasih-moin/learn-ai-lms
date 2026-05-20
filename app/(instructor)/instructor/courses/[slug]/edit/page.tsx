import Link from "next/link";
import { notFound } from "next/navigation";
import { CourseForm } from "@/components/instructor/CourseForm";
import { fetchInstructorCourseBySlug } from "@/lib/instructor-courses-data";
import { Button } from "@/components/ui/button";

export default async function InstructorEditCoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = await fetchInstructorCourseBySlug(slug);
  if (!course) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
            Edit course
          </h1>
          <p className="mt-2 text-slate-600">{course.title}</p>
        </div>
        <Button asChild variant="outline" className="rounded-button">
          <Link href="/instructor/courses">Back to list</Link>
        </Button>
      </div>
      <CourseForm mode="edit" course={course} />
    </div>
  );
}
