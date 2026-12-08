import Link from "next/link";
import type { AdminStats, FlaggedItem, InstructorApplication } from "@/lib/types";
import { TopCoursesChart, UserGrowthChart } from "@/components/admin/AdminCharts";
import { ApprovalQueue } from "@/components/admin/ApprovalQueue";
import { FlagQueue } from "@/components/admin/FlagQueue";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function Tile({ label, value, href }: { label: string; value: number; href?: string }) {
  const body = (
    <CardContent className="min-h-[88px] p-5">
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <p className="mt-2 font-jakarta text-2xl font-bold text-navy-900">
        {value.toLocaleString()}
      </p>
    </CardContent>
  );
  return (
    <Card className="rounded-card border-slate-200 shadow-sm transition-colors has-[a:hover]:border-indigo-200">
      {href ? (
        <Link href={href} className="block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400">
          {body}
        </Link>
      ) : (
        body
      )}
    </Card>
  );
}

export function AdminDashboardView({
  stats,
  applications,
  flags,
}: {
  stats: AdminStats;
  applications: InstructorApplication[];
  flags: FlaggedItem[];
}) {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Admin dashboard
        </h1>
        <p className="mt-2 text-slate-600">Platform growth and everything waiting on you.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Tile label="Users" value={stats.totalUsers} href="/admin/users" />
        <Tile label="Instructors" value={stats.instructors} href="/admin/users" />
        <Tile label="Published courses" value={stats.publishedCourses} href="/admin/courses" />
        <Tile label="Enrollments" value={stats.enrollments} />
        <Tile label="Pending applications" value={stats.pendingApplications} href="/admin/approvals" />
        <Tile label="Open reports" value={stats.openFlags} href="/admin/approvals" />
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">Total users, last 8 weeks</CardTitle>
          </CardHeader>
          <CardContent>
            <UserGrowthChart data={stats.userGrowth} />
          </CardContent>
        </Card>
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">Most enrolled courses</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.topCourses.some((c) => c.enrollments > 0) ? (
              <TopCoursesChart data={stats.topCourses} />
            ) : (
              <p className="flex h-64 items-center justify-center text-sm text-slate-500">
                No enrollments yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">Instructor applications</CardTitle>
        </CardHeader>
        <CardContent>
          <ApprovalQueue initial={applications} />
        </CardContent>
      </Card>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">Reported discussion posts</CardTitle>
        </CardHeader>
        <CardContent>
          <FlagQueue initial={flags} />
        </CardContent>
      </Card>
    </div>
  );
}
