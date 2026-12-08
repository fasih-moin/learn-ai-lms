import type { InstructorStats } from "@/lib/types";
import { CompletionBarChart } from "@/components/instructor/CompletionBarChart";
import { EnrollmentLineChart } from "@/components/instructor/EnrollmentLineChart";
import { StatTile } from "@/components/instructor/InstructorDashboardView";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function InstructorAnalyticsView({ stats }: { stats: InstructorStats }) {
  const last = stats.enrollmentTrend.at(-1)?.students ?? 0;
  const sixMonths = stats.enrollmentTrend.reduce((sum, p) => sum + p.students, 0);
  const hasTrend = sixMonths > 0;
  const withLearners = stats.completion.filter((row) => row.students > 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Analytics
        </h1>
        <p className="mt-2 text-slate-600">
          How many learners join your courses and how far they get.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Enrollments this month" value={last.toLocaleString()} />
        <StatTile label="Last six months" value={sixMonths.toLocaleString()} />
        <StatTile
          label="Finished a course"
          value={stats.completedEnrollments.toLocaleString()}
          hint={`of ${stats.totalEnrollments.toLocaleString()} enrollments`}
        />
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">New enrollments by month</CardTitle>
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
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">Average progress by course</CardTitle>
          </CardHeader>
          <CardContent>
            {withLearners.length > 0 ? (
              <CompletionBarChart data={withLearners} />
            ) : (
              <p className="flex h-72 items-center justify-center text-sm text-slate-500">
                Progress appears once learners enroll.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {stats.completion.length > 0 ? (
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">By course</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead className="text-right">Learners</TableHead>
                  <TableHead className="text-right">Average progress</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.completion.map((row, i) => (
                  <TableRow key={`${row.label}-${i}`}>
                    <TableCell className="font-medium text-navy-900">{row.label}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.students.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.students > 0 ? `${row.rate}%` : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
