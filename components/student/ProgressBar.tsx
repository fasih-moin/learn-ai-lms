"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const [w, setW] = useState(0);
  const pct = Math.min(100, Math.max(0, Math.round(value)));

  useEffect(() => {
    const t = requestAnimationFrame(() => setW(pct));
    return () => cancelAnimationFrame(t);
  }, [pct]);

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex justify-between text-xs font-medium text-slate-600">
        <span>Progress</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-indigo-500 transition-[width] duration-700 ease-out"
          style={{ width: `${w}%` }}
        />
      </div>
    </div>
  );
}
