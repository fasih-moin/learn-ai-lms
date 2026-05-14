import { ApprovalQueue } from "@/components/admin/ApprovalQueue";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminApprovalsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Instructor approvals
        </h1>
        <p className="mt-2 text-slate-600">
          Review applications before issuing instructor roles in production.
        </p>
      </div>
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">Pending queue</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <ApprovalQueue />
        </CardContent>
      </Card>
    </div>
  );
}
