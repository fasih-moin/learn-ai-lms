import Link from "next/link";
import { BarChart3, BookPlus, LineChart, Wand2 } from "lucide-react";
import type { Course, InstructorStats } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { EnrollmentLineChart } from "@/components/instructor/EnrollmentLineChart";
import { CourseThumbnail } from "@/components/shared/CourseThumbnail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="rounded-card border-slate-200 shadow-sm">
      <CardContent className="min-h-[96px] p-6">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="mt-3 font-jakarta text-3xl font-bold text-navy-900">{value}</p>
        {hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export function InstructorDashboardView({
  stats,
  courses,
}: {
  stats: InstructorStats;
  courses: Course[];
}) {
  const completionRate =
    stats.totalEnrollments > 0
      ? Math.round((stats.completedEnrollments / stats.totalEnrollments) * 100)
      : null;
  const hasTrend = stats.enrollmentTrend.some((point) => point.students > 0);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Instructor dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Enrollments, courses and recent activity across your courses.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Students"
          value={stats.totalStudents.toLocaleString()}
          hint={`${stats.totalEnrollments.toLocaleString()} enrollments`}
        />
        <StatTile
          label="Published courses"
          value={String(stats.publishedCourses)}
          hint={stats.draftCourses ? `${stats.draftCourses} in draft` : undefined}
        />
        <StatTile
          label="Completion rate"
          value={completionRate === null ? "—" : `${completionRate}%`}
          hint={`${stats.completedEnrollments.toLocaleString()} finished`}
        />
        <StatTile
          label="Average rating"
          value={stats.avgRating === null ? "—" : stats.avgRating.toFixed(2)}
          hint={stats.avgRating === null ? "No reviews yet" : undefined}
        />
      </div>

      <div className="grid gap-8 xl:grid-cols-3">
        <Card className="rounded-card border-slate-200 shadow-sm xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-jakarta text-lg">New enrollments by month</CardTitle>
            <BarChart3 className="h-5 w-5 text-indigo-500" aria-hidden />
          </CardHeader>
          <CardContent>
            {hasTrend ? (
              <EnrollmentLineChart data={stats.enrollmentTrend} />
            ) : (
              <p className="flex h-72 items-center justify-center text-sm text-slate-500">
                No enrollments in the last six months yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-card border-indigo-100 bg-gradient-to-br from-indigo-50 to-white shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                href: "/instructor/courses/create",
                icon: BookPlus,
                title: "Create a course",
                text: "Start a draft, then add lessons",
              },
              {
                href: courses[0]
                  ? `/instructor/courses/${courses[0].slug}/edit?tab=quizzes`
                  : "/instructor/courses",
                icon: Wand2,
                title: "Build a quiz",
                text: "Draft questions from a lesson with AI",
              },
              {
                href: "/instructor/analytics",
                icon: LineChart,
                title: "See analytics",
                text: "Completion by course",
              },
            ].map(({ href, icon: Icon, title, text }) => (
              <Button
                key={title}
                asChild
                variant="outline"
                className="h-auto w-full justify-start rounded-button border-indigo-200 bg-white py-4 text-left"
              >
                <Link href={href}>
                  <Icon className="mr-3 h-5 w-5 shrink-0 text-indigo-600" aria-hidden />
                  <span>
                    <span className="block font-medium text-navy-900">{title}</span>
                    <span className="text-xs font-normal text-slate-600">{text}</span>
                  </span>
                </Link>
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-jakarta text-lg">Your courses</CardTitle>
          <Button asChild size="sm" className="rounded-button bg-indigo-500 hover:bg-indigo-400">
            <Link href="/instructor/courses/create">New course</Link>
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0 sm:p-6">
          {courses.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-600">
              You have no courses yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[96px]">
                    <span className="sr-only">Cover</span>
                  </TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Learners</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {courses.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="relative h-12 w-20 overflow-hidden rounded-button bg-slate-100">
                        <CourseThumbnail src={c.thumbnail} sizes="80px" />
                      </div>
                    </TableCell>
                    <TableCell className="font-medium text-navy-900">{c.title}</TableCell>
                    <TableCell>{c.enrollmentCount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={
                          c.status === "published"
                            ? "rounded-badge bg-emerald-50 capitalize text-emerald-800"
                            : "rounded-badge bg-amber-50 capitalize text-amber-900"
                        }
                      >
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm" className="rounded-button">
                        <Link href={`/instructor/courses/${c.slug}/edit`}>Edit</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">Recent activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {stats.recentActivity.length === 0 ? (
            <p className="text-sm text-slate-500">
              Enrollments and reviews on your courses will show up here.
            </p>
          ) : (
            stats.recentActivity.map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
              >
                <p className="text-sm text-slate-800">{a.message}</p>
                <time dateTime={a.time} className="shrink-0 text-xs text-slate-500">
                  {timeAgo(a.time)}
                </time>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
