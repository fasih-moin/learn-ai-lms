import type { Metadata } from "next";
import { ApprovalQueue } from "@/components/admin/ApprovalQueue";
import { FlagQueue } from "@/components/admin/FlagQueue";
import { LoadError } from "@/components/shared/LoadError";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchAdminApplications, fetchAdminFlags } from "@/lib/lms";

export const metadata: Metadata = { title: "Approvals" };

export default async function AdminApprovalsPage() {
  const [applications, flags] = await Promise.all([fetchAdminApplications(), fetchAdminFlags()]);
  if (!applications || !flags) return <LoadError what="the review queues" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Approvals and reports
        </h1>
        <p className="mt-2 text-slate-600">
          Approving an application turns the learner into an instructor and notifies them.
        </p>
      </div>
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">
            Instructor applications ({applications.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ApprovalQueue initial={applications} />
        </CardContent>
      </Card>
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">
            Reported discussion posts ({flags.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FlagQueue initial={flags} />
        </CardContent>
      </Card>
    </div>
  );
}
