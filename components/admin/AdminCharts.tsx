"use client";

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

const TOOLTIP_STYLE = { borderRadius: 12, border: "1px solid #e2e8f0" };

export function UserGrowthChart({ data }: { data: { week: string; users: number }[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" vertical={false} />
          <XAxis dataKey="week" tick={{ fontSize: 12 }} stroke="#94a3b8" />
          <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" allowDecimals={false} />
          <Tooltip formatter={(v: number) => [v.toLocaleString(), "Users"]} contentStyle={TOOLTIP_STYLE} />
          <Line type="monotone" dataKey="users" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopCoursesChart({
  data,
}: {
  data: { title: string; enrollments: number }[];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200" horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="title"
            width={140}
            tick={{ fontSize: 11 }}
            stroke="#94a3b8"
            tickFormatter={(t: string) => (t.length > 22 ? `${t.slice(0, 20)}…` : t)}
          />
          <Tooltip
            formatter={(v: number) => [v.toLocaleString(), "Enrollments"]}
            contentStyle={TOOLTIP_STYLE}
          />
          <Bar dataKey="enrollments" fill="#818cf8" radius={[0, 6, 6, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
