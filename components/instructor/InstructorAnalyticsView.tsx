"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EnrollmentLineChart } from "@/components/instructor/EnrollmentLineChart";
import {
  ANALYTICS_COMPLETION_SERIES,
  INSTRUCTOR_ENROLLMENT_TREND,
} from "@/lib/demo-dashboard-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function InstructorAnalyticsView() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Analytics
        </h1>
        <p className="mt-2 text-slate-600">
          Cohort enrollment and weekly completion rates (demo data).
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">
              New enrollments by month
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EnrollmentLineChart data={INSTRUCTOR_ENROLLMENT_TREND} />
          </CardContent>
        </Card>
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">
              Lesson completion rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ANALYTICS_COMPLETION_SERIES}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 12 }}
                    stroke="#94a3b8"
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value}%`, "Completion"]}
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                    }}
                  />
                  <Bar dataKey="rate" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
