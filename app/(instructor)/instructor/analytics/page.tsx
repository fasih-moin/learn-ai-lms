import type { Metadata } from "next";
import { InstructorAnalyticsView } from "@/components/instructor/InstructorAnalyticsView";
import { LoadError } from "@/components/shared/LoadError";
import { fetchInstructorStats } from "@/lib/lms";

export const metadata: Metadata = { title: "Analytics" };

export default async function InstructorAnalyticsPage() {
  const stats = await fetchInstructorStats();
  if (!stats) return <LoadError what="your analytics" />;
  return <InstructorAnalyticsView stats={stats} />;
}
