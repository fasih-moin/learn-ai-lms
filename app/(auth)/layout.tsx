import { GraduationCap } from "lucide-react";

import { isBackendConfigured } from "@/lib/backend-config";

/**
 * The demo logins are shown in demo mode (in-memory data), in local dev, or
 * when a deployment opts in with SHOW_DEMO_ACCOUNTS=1. A production site on a
 * real database hides them: those accounts include an admin.
 */
function showDemoAccounts(): boolean {
  return (
    !isBackendConfigured() ||
    process.env.NODE_ENV !== "production" ||
    process.env.SHOW_DEMO_ACCOUNTS === "1"
  );
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 px-8 py-12 text-white md:max-w-md lg:max-w-lg">
        <div className="pointer-events-none absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.08%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')] opacity-60" />
        <div className="relative space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-button bg-white/15 backdrop-blur">
              <GraduationCap className="h-6 w-6" />
            </div>
            <span className="font-jakarta text-xl font-semibold">LearnAI</span>
          </div>
          <h1 className="font-jakarta text-3xl font-bold leading-tight lg:text-4xl">
            Ship learning experiences your team will actually finish.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-indigo-100">
            Structured courses, measurable progress, and AI that supports—not
            replaces—great instruction.
          </p>
        </div>
        {showDemoAccounts() ? (
          <p className="relative text-xs text-indigo-100/80">
            Demo accounts: student@learnai.dev / instructor@learnai.dev /
            admin@learnai.dev — password{" "}
            <span className="font-mono">password123</span>
          </p>
        ) : null}
      </div>
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
