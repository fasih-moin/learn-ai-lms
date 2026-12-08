"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { User, UserRole } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { initials } from "@/lib/format";
import { NotificationsMenu } from "@/components/layout/NotificationsMenu";

type NavItem = { href: string; label: string; icon: ReactNode };

function navForRole(role: UserRole): NavItem[] {
  if (role === "student") {
    return [
      { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
      { href: "/courses", label: "Courses", icon: <Library /> },
      { href: "/search", label: "Search", icon: <Search /> },
      { href: "/certificates", label: "Certificates", icon: <Award /> },
      { href: "/profile", label: "Profile", icon: <Settings /> },
    ];
  }
  if (role === "instructor") {
    return [
      {
        href: "/instructor/dashboard",
        label: "Dashboard",
        icon: <LayoutDashboard />,
      },
      {
        href: "/instructor/courses",
        label: "My courses",
        icon: <BookOpen />,
      },
      {
        href: "/instructor/analytics",
        label: "Analytics",
        icon: <BarChart3 />,
      },
      {
        href: "/search",
        label: "Search",
        icon: <Search />,
      },
      { href: "/profile", label: "Profile", icon: <Settings /> },
    ];
  }
  return [
    { href: "/admin/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
    { href: "/search", label: "Search", icon: <Search /> },
    { href: "/admin/users", label: "Users", icon: <Users /> },
    { href: "/admin/courses", label: "Courses", icon: <BookOpen /> },
    { href: "/admin/approvals", label: "Approvals", icon: <ClipboardCheck /> },
    { href: "/profile", label: "Profile", icon: <Settings /> },
  ];
}

function SidebarInner({
  role,
  user,
  onNavigate,
}: {
  role: UserRole;
  user: User;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const items = navForRole(role);
  const { logout } = useAuth();

  return (
    <div className="flex h-full flex-col bg-navy-800 text-slate-100">
      <div className="flex items-center gap-2 px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-button bg-indigo-500 text-white">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <p className="font-jakarta text-sm font-semibold">LearnAI</p>
          <p className="text-xs capitalize text-slate-400">{role}</p>
        </div>
      </div>
      <Separator className="bg-navy-700" />
      <nav className="flex-1 space-y-1 px-3 py-4">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-button px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-indigo-500 text-white"
                  : "text-slate-300 hover:bg-navy-700 hover:text-white",
              )}
            >
              <span className="[&>svg]:h-4 [&>svg]:w-4">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto border-t border-navy-700 p-4">
        <div className="flex items-center gap-3 rounded-card bg-navy-900/60 p-3">
          <Avatar className="h-10 w-10 border border-navy-700">
            <AvatarFallback className="bg-indigo-500 text-xs text-white">
              {initials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-slate-400">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-2 flex w-full items-center gap-3 rounded-button px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-navy-700 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  );
}

export function Sidebar({
  role,
  user,
}: {
  role: UserRole;
  user: User;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-navy-700 md:block">
        <SidebarInner role={role} user={user} />
      </aside>
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <span className="font-jakarta text-sm font-semibold text-navy-900">
          LearnAI
        </span>
        <div className="flex items-center gap-1">
          <NotificationsMenu />
          <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shrink-0">
              <Menu className="h-5 w-5" />
              <span className="sr-only">Open menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SidebarInner
              role={role}
              user={user}
              onNavigate={() => setOpen(false)}
            />
          </SheetContent>
          </Sheet>
        </div>
      </div>
    </>
  );
}
