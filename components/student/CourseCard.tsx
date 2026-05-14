import Image from "next/image";
import Link from "next/link";
import { Clock, Star, User } from "lucide-react";
import type { Course } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";

export function CourseCard({ course }: { course: Course }) {
  return (
    <Link href={`/courses/${course.slug}`} className="group block h-full">
      <Card className="h-full overflow-hidden rounded-card border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
          <Image
            src={course.thumbnail}
            alt={course.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            sizes="(max-width: 768px) 100vw, 33vw"
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <Badge
              variant="secondary"
              className="rounded-badge bg-white/95 text-xs font-medium text-navy-900 shadow-sm"
            >
              {course.category}
            </Badge>
            {course.isFree ? (
              <Badge className="rounded-badge bg-success text-xs text-white hover:bg-success">
                Free
              </Badge>
            ) : null}
          </div>
        </div>
        <CardContent className="min-h-[140px] space-y-2 p-6">
          <h3 className="font-jakarta text-lg font-semibold leading-snug text-navy-900 group-hover:text-indigo-500">
            {course.title}
          </h3>
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <User className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">{course.instructor.name}</span>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-6 py-4 text-sm text-slate-600">
          <span className="flex items-center gap-1">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="font-medium text-navy-900">{course.rating}</span>
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-4 w-4 text-slate-400" />
            {Math.round(course.duration / 60)}h
          </span>
          <span
            className={cn(
              "ml-auto rounded-badge px-2 py-0.5 text-xs font-medium",
              course.level === "Beginner" && "bg-emerald-50 text-emerald-700",
              course.level === "Intermediate" && "bg-amber-50 text-amber-800",
              course.level === "Advanced" && "bg-rose-50 text-rose-700",
            )}
          >
            {course.level}
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
