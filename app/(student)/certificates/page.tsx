import type { Metadata } from "next";
import Link from "next/link";
import { Award, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { fetchMyCertificates } from "@/lib/lms";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  const certificates = await fetchMyCertificates();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Certificates
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          A certificate is issued automatically when you finish every lesson of a course. Each
          one has a public link you can share so others can verify it.
        </p>
      </div>

      {certificates.length === 0 ? (
        <Card className="rounded-card border-dashed border-slate-200">
          <CardContent className="space-y-4 p-12 text-center">
            <p className="text-sm text-slate-600">
              Complete a course to earn your first certificate.
            </p>
            <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
              <Link href="/dashboard">Continue learning</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {certificates.map((c) => (
            <Card key={c.id} className="overflow-hidden rounded-card border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-white px-6 py-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-white">
                  <Award className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                    Certificate of completion
                  </p>
                  <CardTitle className="font-jakarta text-base leading-snug text-navy-900">
                    {c.courseTitle}
                  </CardTitle>
                </div>
              </div>
              <CardHeader className="pb-2">
                <CardDescription>Issued on {formatDate(c.issuedAt, "long")}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-0">
                <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
                  <Link href={c.certificateUrl}>View &amp; print</Link>
                </Button>
                <Button variant="ghost" className="rounded-button" asChild>
                  <Link href={`/courses/${c.courseSlug}`}>
                    <ExternalLink className="h-4 w-4" />
                    Course
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
