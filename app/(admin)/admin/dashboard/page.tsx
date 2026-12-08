import type { Metadata } from "next";
import { AdminDashboardView } from "@/components/admin/AdminDashboardView";
import { LoadError } from "@/components/shared/LoadError";
import { fetchAdminApplications, fetchAdminFlags, fetchAdminStats } from "@/lib/lms";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminDashboardPage() {
  const [stats, applications, flags] = await Promise.all([
    fetchAdminStats(),
    fetchAdminApplications(),
    fetchAdminFlags(),
  ]);
  if (!stats || !applications || !flags) return <LoadError what="the admin dashboard" />;
  return <AdminDashboardView stats={stats} applications={applications} flags={flags} />;
}
