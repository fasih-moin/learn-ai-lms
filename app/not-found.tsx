import Link from "next/link";
import { FileQuestion, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-slate-50 px-6 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
        <FileQuestion className="h-8 w-8" />
      </div>
      <h1 className="mt-6 font-jakarta text-3xl font-bold text-navy-900 sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-slate-600">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
          <Link href="/" className="inline-flex items-center gap-2">
            <Home className="h-4 w-4" />
            Back home
          </Link>
        </Button>
        <Button asChild variant="outline" className="rounded-button">
          <Link href="/courses">Browse courses</Link>
        </Button>
      </div>
    </div>
  );
}
