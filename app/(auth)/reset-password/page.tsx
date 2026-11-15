import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/account/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ uid?: string; token?: string }>;
}) {
  const { uid, token } = await searchParams;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-jakarta text-2xl font-bold text-navy-900">Choose a new password</h2>
        <p className="mt-2 text-sm text-slate-600">
          Pick a password you do not use anywhere else.
        </p>
      </div>
      {uid && token ? (
        <ResetPasswordForm uid={uid} token={token} />
      ) : (
        <p className="rounded-card border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          This reset link is incomplete. Request a new one from the{" "}
          <Link href="/forgot-password" className="font-medium underline">
            forgot password
          </Link>{" "}
          page.
        </p>
      )}
      <p className="text-center text-sm text-slate-600">
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
