"use client";

import { useAuth } from "@/hooks/useAuth";
import { MOCK_COURSES } from "@/lib/mock-courses";
import type { Certificate, User } from "@/lib/types";
import { Award, Download, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function buildDemoCertificates(student: User): Certificate[] {
  return MOCK_COURSES.slice(0, 3).map((course, i) => ({
    id: `cert-${course.id}`,
    student,
    course,
    issuedAt: new Date(2026, 4 - i, 8 + i * 2).toISOString(),
    certificateUrl: "#",
  }));
}

export function CertificatesView() {
  const { user, hydrated } = useAuth();

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-card" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) return null;

  const items = buildDemoCertificates(user);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Certificates
        </h1>
        <p className="mt-2 max-w-2xl text-slate-600">
          Download credentials for completed programs. In production, each PDF
          is signed and stored securely.
        </p>
      </div>

      {items.length === 0 ? (
        <Card className="rounded-card border-dashed border-slate-200">
          <CardContent className="p-12 text-center text-sm text-slate-600">
            Complete a course to unlock your first certificate.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {items.map((c) => (
            <Card
              key={c.id}
              className="overflow-hidden rounded-card border-slate-200 shadow-sm"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-indigo-50 to-white px-6 py-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500 text-white">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-indigo-600">
                    Certificate of completion
                  </p>
                  <CardTitle className="font-jakarta text-base leading-snug text-navy-900">
                    {c.course.title}
                  </CardTitle>
                </div>
              </div>
              <CardHeader className="pb-2">
                <CardDescription>
                  Issued on{" "}
                  {new Date(c.issuedAt).toLocaleDateString(undefined, {
                    dateStyle: "long",
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2 pt-0">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-button"
                  disabled
                  title="Connect storage to enable downloads"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </Button>
                <Button type="button" variant="ghost" className="rounded-button" asChild>
                  <a href={`/courses/${c.course.slug}`}>
                    <ExternalLink className="h-4 w-4" />
                    View course
                  </a>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
