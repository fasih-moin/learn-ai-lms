import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { getSessionUser } from "@/lib/get-session-user";
import { AppShell } from "@/components/layout/AppShell";

export default async function CoursesSectionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (user?.role === "student") {
    return <AppShell user={user}>{children}</AppShell>;
  }
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar variant="public" />
      <div className="flex flex-1 flex-col bg-slate-50 py-10">{children}</div>
      <Footer />
    </div>
  );
}
