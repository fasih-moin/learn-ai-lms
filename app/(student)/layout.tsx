import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/get-session-user";
import { dashboardPathForRole } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";

export default async function StudentGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "student") redirect(dashboardPathForRole(user.role));
  return <AppShell user={user}>{children}</AppShell>;
}
