"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GraduationCap, LayoutDashboard, LogOut, Menu, Search, UserRound } from "lucide-react";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { NotificationsMenu } from "@/components/layout/NotificationsMenu";
import { dashboardPathForRole } from "@/lib/auth";
import { initials } from "@/lib/format";

const publicLinks = [
  { href: "/courses", label: "Courses" },
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
];

export function Navbar({
  variant,
  user: userProp,
}: {
  variant: "public" | "authenticated";
  user?: User | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user: ctxUser, logout } = useAuth();
  const user = userProp ?? ctxUser;
  const [publicMenuOpen, setPublicMenuOpen] = useState(false);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b backdrop-blur",
        variant === "public"
          ? "border-slate-200/80 bg-white/90"
          : "border-slate-200 bg-white/95 md:top-0",
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center gap-4 px-4 sm:px-6",
          variant === "public" && "mx-auto max-w-6xl",
        )}
      >
        <Link
          href="/"
          className={cn(
            "flex shrink-0 items-center gap-2",
            variant === "authenticated" && "md:hidden",
          )}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-button bg-indigo-500 text-white">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="font-jakarta text-lg font-semibold text-navy-900">
            LearnAI
          </span>
        </Link>

        {variant === "public" && (
          <nav className="ml-4 hidden flex-1 items-center gap-4 sm:ml-6 sm:flex sm:gap-6">
            {publicLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "text-sm font-medium text-slate-600 hover:text-indigo-500",
                  pathname === l.href && "text-indigo-500",
                )}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}

        {variant === "authenticated" && (
          <form
            className="mx-auto hidden max-w-md flex-1 md:block"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const raw = String(fd.get("q") ?? "").trim();
              if (raw) {
                router.push(`/search?q=${encodeURIComponent(raw)}`);
              } else {
                router.push("/search");
              }
            }}
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                name="q"
                placeholder="Search courses…"
                className="rounded-button pl-9"
                aria-label="Search"
                defaultValue=""
              />
            </div>
          </form>
        )}

        <div className="ml-auto flex items-center gap-2">
          {variant === "public" ? (
            <>
              <Sheet open={publicMenuOpen} onOpenChange={setPublicMenuOpen}>
                <SheetTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="sm:hidden"
                    aria-label="Open menu"
                  >
                    <Menu className="h-5 w-5 text-slate-700" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[min(100%,20rem)]">
                  <SheetHeader>
                    <SheetTitle className="font-jakarta text-left">Menu</SheetTitle>
                  </SheetHeader>
                  <nav className="mt-6 flex flex-col gap-1 border-t border-slate-100 pt-4">
                    {publicLinks.map((l) => (
                      <Link
                        key={l.href}
                        href={l.href}
                        className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy-900 hover:bg-slate-100"
                        onClick={() => setPublicMenuOpen(false)}
                      >
                        {l.label}
                      </Link>
                    ))}
                    {user ? (
                      <Button
                        asChild
                        className="mt-2 rounded-button bg-indigo-500 hover:bg-indigo-400"
                      >
                        <Link
                          href={dashboardPathForRole(user.role)}
                          onClick={() => setPublicMenuOpen(false)}
                        >
                          Go to dashboard
                        </Link>
                      </Button>
                    ) : (
                      <>
                        <Link
                          href="/login"
                          className="rounded-lg px-3 py-2.5 text-sm font-medium text-navy-900 hover:bg-slate-100"
                          onClick={() => setPublicMenuOpen(false)}
                        >
                          Log in
                        </Link>
                        <Button
                          asChild
                          className="mt-2 rounded-button bg-indigo-500 hover:bg-indigo-400"
                        >
                          <Link href="/register" onClick={() => setPublicMenuOpen(false)}>
                            Get started
                          </Link>
                        </Button>
                      </>
                    )}
                  </nav>
                </SheetContent>
              </Sheet>
              {user ? (
                <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
                  <Link href={dashboardPathForRole(user.role)}>Dashboard</Link>
                </Button>
              ) : (
                <>
                  <Button variant="ghost" asChild className="hidden sm:inline-flex">
                    <Link href="/login">Log in</Link>
                  </Button>
                  <Button
                    asChild
                    className="hidden rounded-button bg-indigo-500 hover:bg-indigo-400 sm:inline-flex"
                  >
                    <Link href="/register">Get started</Link>
                  </Button>
                  <Button
                    asChild
                    className="rounded-button bg-indigo-500 hover:bg-indigo-400 sm:hidden"
                  >
                    <Link href="/register">Start</Link>
                  </Button>
                </>
              )}
            </>
          ) : user ? (
            <>
              <NotificationsMenu />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative h-10 w-10 rounded-full p-0"
                  >
                    <Avatar className="h-9 w-9 border border-slate-200">
                      <AvatarFallback className="bg-indigo-100 text-indigo-700">
                        {initials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-0.5">
                      <span className="text-sm font-medium">{user.name}</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {user.email}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href={dashboardPathForRole(user.role)}>
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      Dashboard
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profile">
                      <UserRound className="mr-2 h-4 w-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void logout()}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
