import type { Metadata } from "next";
import { InstructorDashboardView } from "@/components/instructor/InstructorDashboardView";
import { LoadError } from "@/components/shared/LoadError";
import { fetchInstructorCourses, fetchInstructorStats } from "@/lib/lms";

export const metadata: Metadata = { title: "Instructor dashboard" };

export default async function InstructorDashboardPage() {
  const [stats, courses] = await Promise.all([fetchInstructorStats(), fetchInstructorCourses()]);
  if (!stats || !courses) return <LoadError what="your dashboard" />;
  return <InstructorDashboardView stats={stats} courses={courses} />;
}
