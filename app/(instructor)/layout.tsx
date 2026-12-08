import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/get-session-user";
import { dashboardPathForRole } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";

export default async function InstructorGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  // Admins share the course editor so they can fix any course.
  if (user.role === "student") redirect(dashboardPathForRole(user.role));
  return <AppShell user={user}>{children}</AppShell>;
}
