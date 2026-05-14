"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ADMIN_TOP_COURSES,
  ADMIN_USER_GROWTH,
  MOCK_FLAGGED,
  type FlaggedItem,
} from "@/lib/demo-dashboard-data";
import { ApprovalQueue } from "@/components/admin/ApprovalQueue";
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
import { Badge } from "@/components/ui/badge";

function severityBadge(sev: FlaggedItem["severity"]) {
  if (sev === "high")
    return (
      <Badge className="rounded-badge bg-danger text-white hover:bg-danger">
        High
      </Badge>
    );
  if (sev === "medium")
    return (
      <Badge className="rounded-badge bg-warning text-navy-900 hover:bg-warning">
        Medium
      </Badge>
    );
  return (
    <Badge variant="secondary" className="rounded-badge">
      Low
    </Badge>
  );
}

export function AdminDashboardView() {
  const [flagged, setFlagged] = useState(() => [...MOCK_FLAGGED]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Admin dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Platform health, growth, and moderation queue (demo data).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total users", value: "28.1k" },
          { label: "Active courses", value: "326" },
          { label: "Instructors", value: "412" },
          { label: "Pending reviews", value: "18" },
          { label: "Open flags", value: String(flagged.length) },
        ].map((m) => (
          <Card key={m.label} className="rounded-card border-slate-200 shadow-sm">
            <CardContent className="min-h-[88px] p-5">
              <p className="text-xs font-medium text-slate-600">{m.label}</p>
              <p className="mt-2 font-jakarta text-2xl font-bold text-navy-900">
                {m.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">User growth</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={ADMIN_USER_GROWTH}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                  <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="users"
                    stroke="#6366f1"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-card border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="font-jakarta text-lg">Top courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ADMIN_TOP_COURSES} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" />
                  <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis
                    type="category"
                    dataKey="title"
                    width={120}
                    tick={{ fontSize: 10 }}
                    stroke="#94a3b8"
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                    }}
                  />
                  <Bar dataKey="enrollments" fill="#818cf8" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">
            Pending instructor approvals
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <ApprovalQueue />
        </CardContent>
      </Card>

      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">Flagged content</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Excerpt</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flagged.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="capitalize">{f.type}</TableCell>
                  <TableCell className="font-medium text-navy-900">
                    {f.courseTitle}
                  </TableCell>
                  <TableCell className="max-w-md text-sm text-slate-600">
                    {f.excerpt}
                  </TableCell>
                  <TableCell>{severityBadge(f.severity)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-button"
                      type="button"
                      onClick={() => setFlagged((rows) => rows.filter((x) => x.id !== f.id))}
                    >
                      Dismiss
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
