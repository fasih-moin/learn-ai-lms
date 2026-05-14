"use client";

import { useState } from "react";
import {
  MOCK_PENDING_INSTRUCTORS,
  type PendingInstructor,
} from "@/lib/demo-dashboard-data";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ApprovalQueue() {
  const [rows, setRows] = useState<PendingInstructor[]>(
    () => [...MOCK_PENDING_INSTRUCTORS],
  );

  function remove(id: string) {
    setRows((r) => r.filter((x) => x.id !== id));
  }

  if (rows.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
        No pending instructor applications.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Expertise</TableHead>
          <TableHead>Applied</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="font-medium text-navy-900">{row.name}</TableCell>
            <TableCell>{row.email}</TableCell>
            <TableCell className="max-w-[200px] truncate text-slate-600">
              {row.expertise}
            </TableCell>
            <TableCell className="text-slate-600">{row.appliedAt}</TableCell>
            <TableCell className="text-right space-x-2">
              <Button
                size="sm"
                className="rounded-button bg-success text-white hover:bg-success/90"
                type="button"
                onClick={() => remove(row.id)}
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="rounded-button border-danger text-danger hover:bg-red-50"
                type="button"
                onClick={() => remove(row.id)}
              >
                Reject
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
