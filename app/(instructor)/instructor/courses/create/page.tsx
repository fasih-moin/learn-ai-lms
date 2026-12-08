import type { Metadata } from "next";
import Link from "next/link";
import { CourseForm } from "@/components/instructor/CourseForm";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Create course" };

export default function InstructorCreateCoursePage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
            Create course
          </h1>
          <p className="mt-2 text-slate-600">
            Start with the basics. You add lessons and quizzes on the next screen.
          </p>
        </div>
        <Button asChild variant="outline" className="rounded-button">
          <Link href="/instructor/courses">Back to list</Link>
        </Button>
      </div>
      <CourseForm mode="create" />
    </div>
  );
}
