"use client";

import Image from "next/image";
import Link from "next/link";
import { BarChart2, BarChart3, FileText, Sparkles, Wand2 } from "lucide-react";
import type { Course } from "@/lib/types";
import { MOCK_COURSES } from "@/lib/mock-courses";
import {
  INSTRUCTOR_ACTIVITIES,
  INSTRUCTOR_ENROLLMENT_TREND,
} from "@/lib/demo-dashboard-data";
import { EnrollmentLineChart } from "@/components/instructor/EnrollmentLineChart";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const instructorCourses: Course[] = MOCK_COURSES.slice(0, 4);

export function InstructorDashboardView() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Instructor dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Snapshot of enrollments, courses, and recent classroom activity.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total students", value: "4.2k" },
          { label: "Active courses", value: String(instructorCourses.length) },
          { label: "Revenue (MTD)", value: "$18.4k" },
          { label: "Avg. course rating", value: "4.85" },
        ].map((m) => (
          <Card key={m.label} className="rounded-card border-slate-200 shadow-sm">
            <CardContent className="min-h-[96px] p-6">
              <p className="text-sm font-medium text-slate-600">{m.label}</p>
              <p className="mt-3 font-jakarta text-3xl font-bold text-navy-900">
                {m.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-3">
        <Card className="rounded-card border-slate-200 shadow-sm xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-jakarta text-lg">
              Enrollment trend
            </CardTitle>
            <BarChart3 className="h-5 w-5 text-indigo-500" />
          </CardHeader>
          <CardContent>
            <EnrollmentLineChart data={INSTRUCTOR_ENROLLMENT_TREND} />
          </CardContent>
        </Card>

        <Card className="rounded-card border-indigo-100 bg-gradient-to-br from-indigo-50 to-white shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-jakarta text-lg">
              <Sparkles className="h-5 w-5 text-indigo-500" />
              AI tools
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              className="h-auto w-full justify-start rounded-button border-indigo-200 py-4 text-left"
              type="button"
            >
              <Wand2 className="mr-3 h-5 w-5 shrink-0 text-indigo-600" />
              <span>
                <span className="block font-medium text-navy-900">
                  Generate quiz
                </span>
                <span className="text-xs font-normal text-slate-600">
                  From lesson transcript or notes
                </span>
              </span>
            </Button>
            <Button
              variant="outline"
              className="h-auto w-full justify-start rounded-button border-indigo-200 py-4 text-left"
              type="button"
            >
              <FileText className="mr-3 h-5 w-5 shrink-0 text-indigo-600" />
              <span>
                <span className="block font-medium text-navy-900">
                  Summarize lecture
                </span>
                <span className="text-xs font-normal text-slate-600">
                  Chapter-level study guide
                </span>
              </span>
            </Button>
            <Button
              variant="outline"
              className="h-auto w-full justify-start rounded-button border-indigo-200 py-4 text-left"
              type="button"
            >
              <BarChart2 className="mr-3 h-5 w-5 shrink-0 text-indigo-600" />
              <span>
                <span className="block font-medium text-navy-900">
                  Analyze performance
                </span>
                <span className="text-xs font-normal text-slate-600">
                  Drop-off and quiz difficulty signals
                </span>
              </span>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-jakarta text-lg">Your courses</CardTitle>
          <Button asChild size="sm" className="rounded-button bg-indigo-500">
            <Link href="/instructor/courses/create">New course</Link>
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0 sm:p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[72px]"> </TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Enrollment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {instructorCourses.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <div className="relative h-12 w-20 overflow-hidden rounded-button bg-slate-100">
                      <Image
                        src={c.thumbnail}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-navy-900">
                    {c.title}
                  </TableCell>
                  <TableCell>{c.enrollmentCount.toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={
                        c.status === "published"
                          ? "rounded-badge bg-emerald-50 text-emerald-800"
                          : "rounded-badge bg-amber-50 text-amber-900"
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
        </CardContent>
      </Card>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">Recent activity</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {INSTRUCTOR_ACTIVITIES.map((a) => (
            <div
              key={a.id}
              className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
            >
              <p className="text-sm text-slate-800">{a.message}</p>
              <span className="shrink-0 text-xs text-slate-500">{a.time}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
