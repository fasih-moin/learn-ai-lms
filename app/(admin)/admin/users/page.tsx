import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminUsersTable } from "@/components/admin/AdminUsersTable";
import { LoadError } from "@/components/shared/LoadError";
import { Card, CardContent } from "@/components/ui/card";
import { getSessionUser } from "@/lib/get-session-user";
import { fetchAdminUsers } from "@/lib/lms";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage() {
  const [user, data] = await Promise.all([getSessionUser(), fetchAdminUsers()]);
  if (!user) redirect("/login");
  if (!data) return <LoadError what="the user list" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">Users</h1>
        <p className="mt-2 text-slate-600">
          Change roles or deactivate accounts. You cannot change your own account here.
        </p>
      </div>
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardContent className="p-6">
          <AdminUsersTable initial={data} currentUserId={user.id} />
        </CardContent>
      </Card>
    </div>
  );
}
