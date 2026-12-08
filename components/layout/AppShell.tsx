import type { ReactNode } from "react";
import type { User } from "@/lib/types";
import { AuthHydrator } from "@/components/layout/AuthHydrator";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";

export function AppShell({
  user,
  children,
}: {
  user: User;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-1 flex-col bg-slate-50 md:flex-row">
      <AuthHydrator user={user} />
      <Sidebar role={user.role} user={user} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 hidden md:block">
          <Navbar variant="authenticated" user={user} />
        </div>
        <main className="flex-1 p-4 sm:p-6 md:p-8">{children}</main>
      </div>
    </div>
  );
}
