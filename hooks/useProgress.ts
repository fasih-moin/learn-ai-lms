"use client";

import { useMemo } from "react";
import type { Enrollment } from "@/lib/types";

export function useProgress(enrollments: Enrollment[]) {
  return useMemo(() => {
    const avg =
      enrollments.length === 0
        ? 0
        : Math.round(
            enrollments.reduce((s, e) => s + e.progress, 0) /
              enrollments.length,
          );
    return { averageProgress: avg, count: enrollments.length };
  }, [enrollments]);
}
