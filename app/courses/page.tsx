import type { Metadata } from "next";
import { CourseCatalogView } from "@/components/student/CourseCatalogView";
import { fetchPublishedCourses } from "@/lib/lms";

export const metadata: Metadata = { title: "Course catalog" };

export default async function CoursesCatalogPage() {
  const courses = await fetchPublishedCourses();
  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <h1 className="font-jakarta text-3xl font-bold text-navy-900 sm:text-4xl">
          Course catalog
        </h1>
        <p className="mt-3 text-slate-600">
          Search and filter programs across AI, data, and product skills.
        </p>
      </div>
      <CourseCatalogView courses={courses} />
    </div>
  );
}
