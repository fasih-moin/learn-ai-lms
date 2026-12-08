"use client";

import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { AdminUser, UserRole } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SELECT_CLASS =
  "h-9 rounded-button border border-input bg-white px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50";

type UsersPayload = { users: AdminUser[]; total: number };

export function AdminUsersTable({
  initial,
  currentUserId,
}: {
  initial: UsersPayload;
  currentUserId: string;
}) {
  const [data, setData] = useState(initial);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<"" | UserRole>("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load(q: string, r: string) {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (r) params.set("role", r);
      const qs = params.toString();
      const { data: next } = await nextApi.get<UsersPayload>(
        `/api/lms/admin/users${qs ? `?${qs}` : ""}`,
      );
      setData(next);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load users."));
    } finally {
      setLoading(false);
    }
  }

  async function update(user: AdminUser, patch: { role?: UserRole; isActive?: boolean }) {
    if (patch.role === "admin" && !window.confirm(`Give ${user.name} full admin access?`)) return;
    if (patch.isActive === false && !window.confirm(`Deactivate ${user.name}? They can no longer log in.`)) {
      return;
    }
    setBusyId(user.id);
    setError(null);
    try {
      const { data: res } = await nextApi.patch<{ user: AdminUser }>(
        `/api/lms/admin/users/${user.id}`,
        patch,
      );
      setData((d) => ({
        ...d,
        users: d.users.map((u) => (u.id === res.user.id ? { ...u, ...res.user } : u)),
      }));
    } catch (err) {
      setError(apiErrorMessage(err, "Could not update the user."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          void load(query, role);
        }}
      >
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden />
          <Input
            aria-label="Search by name or email"
            placeholder="Search name or email"
            className="rounded-button pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by role"
          className={SELECT_CLASS}
          value={role}
          onChange={(e) => {
            const next = e.target.value as "" | UserRole;
            setRole(next);
            void load(query, next);
          }}
        >
          <option value="">All roles</option>
          <option value="student">Students</option>
          <option value="instructor">Instructors</option>
          <option value="admin">Admins</option>
        </select>
        <Button type="submit" variant="outline" className="rounded-button" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Search
        </Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <p className="text-sm text-slate-500" aria-live="polite">
        {data.total === data.users.length
          ? `${data.total.toLocaleString()} ${data.total === 1 ? "user" : "users"}`
          : `Showing ${data.users.length} of ${data.total.toLocaleString()} users. Search to narrow down.`}
      </p>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Last login</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className={loading ? "opacity-50" : undefined}>
            {data.users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-sm text-slate-500">
                  No users match.
                </TableCell>
              </TableRow>
            ) : null}
            {data.users.map((u) => {
              const isSelf = u.id === currentUserId;
              const busy = busyId === u.id;
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-medium text-navy-900">
                    {u.name}
                    {isSelf ? <span className="ml-1 text-xs text-slate-500">(you)</span> : null}
                  </TableCell>
                  <TableCell className="text-slate-700">{u.email}</TableCell>
                  <TableCell>
                    <select
                      aria-label={`Role for ${u.name}`}
                      className={SELECT_CLASS}
                      value={u.role}
                      disabled={isSelf || busy}
                      onChange={(e) => void update(u, { role: e.target.value as UserRole })}
                    >
                      <option value="student">Student</option>
                      <option value="instructor">Instructor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={
                          u.isActive
                            ? "rounded-badge bg-emerald-50 text-emerald-800"
                            : "rounded-badge bg-slate-100 text-slate-600"
                        }
                      >
                        {u.isActive ? "Active" : "Deactivated"}
                      </Badge>
                      {!isSelf ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          disabled={busy}
                          onClick={() => void update(u, { isActive: !u.isActive })}
                        >
                          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                          {u.isActive ? "Deactivate" : "Reactivate"}
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-slate-600">
                    {formatDate(u.createdAt)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-slate-600">
                    {u.lastLogin ? formatDate(u.lastLogin) : "Never"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
