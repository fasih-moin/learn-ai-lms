"use client";

import { useMemo, useState } from "react";
import type { Course } from "@/lib/types";
import { MOCK_COURSES } from "@/lib/mock-courses";

type Filters = {
  levels: string[];
  minRating: number | null;
  maxDuration: number | null;
};

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

export function useCourses(initial?: Course[]) {
  const source = initial ?? MOCK_COURSES;
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>({
    levels: [],
    minRating: null,
    maxDuration: null,
  });

  const courses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return source.filter((c) => {
      if (q && !(`${c.title} ${c.description} ${c.category}`.toLowerCase().includes(q))) {
        return false;
      }
      if (filters.levels.length && !filters.levels.includes(c.level)) {
        return false;
      }
      if (filters.minRating != null && c.rating < filters.minRating) {
        return false;
      }
      if (filters.maxDuration != null && c.duration > filters.maxDuration) {
        return false;
      }
      return true;
    });
  }, [filters, query, source]);

  return {
    courses,
    query,
    setQuery,
    filters,
    setFilters,
    levelOptions: LEVELS,
  };
}
