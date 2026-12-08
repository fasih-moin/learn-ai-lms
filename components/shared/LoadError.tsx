import { AlertTriangle } from "lucide-react";

/** Shown when a page's data could not be loaded from the API. */
export function LoadError({ what }: { what: string }) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-xl items-start gap-3 rounded-card border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <div>
        <p className="font-medium">We could not load {what}.</p>
        <p className="mt-1 text-amber-900/80">
          The learning API did not respond. Check that the backend is running, then reload
          this page.
        </p>
      </div>
    </div>
  );
}
