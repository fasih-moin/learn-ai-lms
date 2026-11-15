import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GraduationCap, ShieldCheck } from "lucide-react";
import { PrintButton } from "@/components/shared/PrintButton";
import { formatDate, formatDuration } from "@/lib/format";
import { fetchCertificate } from "@/lib/lms";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const certificate = await fetchCertificate(code);
  return certificate
    ? { title: `Certificate · ${certificate.courseTitle}`, robots: { index: false } }
    : { title: "Certificate not found" };
}

/** Public, shareable certificate page. Anyone with the link can verify it. */
export default async function CertificatePage({ params }: Props) {
  const { code } = await params;
  if (!/^[A-Za-z0-9]{8,64}$/.test(code)) notFound();
  const certificate = await fetchCertificate(code);
  if (!certificate) notFound();

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/" className="flex items-center gap-2 font-jakarta font-semibold text-navy-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-button bg-indigo-500 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            LearnAI
          </Link>
          <PrintButton />
        </div>

        <article className="relative overflow-hidden rounded-card border-[10px] border-double border-indigo-200 bg-white px-6 py-14 text-center shadow-lg sm:px-16 print:border-indigo-300 print:shadow-none">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-600">
            Certificate of completion
          </p>
          <p className="mt-10 text-sm text-slate-500">This certifies that</p>
          <h1 className="mt-3 font-jakarta text-4xl font-bold text-navy-900 sm:text-5xl">
            {certificate.studentName}
          </h1>
          <p className="mt-8 text-sm text-slate-500">has successfully completed</p>
          <h2 className="mt-3 font-jakarta text-2xl font-semibold text-indigo-700 sm:text-3xl">
            {certificate.courseTitle}
          </h2>
          <p className="mt-4 text-sm text-slate-600">
            {formatDuration(certificate.durationMinutes)} of instruction · taught by{" "}
            {certificate.instructorName}
          </p>

          <div className="mx-auto mt-12 grid max-w-xl gap-6 border-t border-slate-200 pt-8 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Issued</p>
              <p className="mt-1 font-medium text-navy-900">
                {formatDate(certificate.issuedAt, "long")}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Certificate ID</p>
              <p className="mt-1 break-all font-mono text-xs text-navy-900">{certificate.code}</p>
            </div>
          </div>
        </article>

        <p className="flex items-center justify-center gap-2 text-sm text-emerald-700 print:hidden">
          <ShieldCheck className="h-4 w-4" />
          Verified: this certificate was issued by LearnAI and this page is its official record.
        </p>
      </div>
    </div>
  );
}
