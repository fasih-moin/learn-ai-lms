import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoadError } from "@/components/shared/LoadError";
import { StudentDashboard } from "@/components/student/StudentDashboard";
import { getSessionUser } from "@/lib/get-session-user";
import { fetchStudentDashboard } from "@/lib/lms";

export const metadata: Metadata = { title: "Dashboard" };

export default async function StudentDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const data = await fetchStudentDashboard();
  if (!data) return <LoadError what="your dashboard" />;
  return <StudentDashboard user={user} data={data} />;
}
