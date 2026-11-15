import Image from "next/image";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTIMIZED_HOSTS = new Set(["images.unsplash.com"]);

function isOptimizable(src: string): boolean {
  try {
    return OPTIMIZED_HOSTS.has(new URL(src).hostname);
  } catch {
    return false;
  }
}

function isHttpUrl(src: string): boolean {
  return /^https?:\/\//i.test(src);
}

/**
 * Course cover that fills its (relative, sized) parent. Instructors can paste
 * any image URL, so hosts outside the optimizer allow-list are served as-is,
 * and a missing/invalid URL falls back to a placeholder instead of crashing.
 */
export function CourseThumbnail({
  src,
  alt = "",
  sizes,
  className,
}: {
  src: string;
  alt?: string;
  sizes: string;
  className?: string;
}) {
  if (!src || !isHttpUrl(src)) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-100 to-slate-100 text-indigo-300">
        <BookOpen className="h-8 w-8" aria-hidden />
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={!isOptimizable(src)}
      className={cn("object-cover", className)}
    />
  );
}
