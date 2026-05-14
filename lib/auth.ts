import type { UserRole } from "@/lib/types";

export function dashboardPathForRole(role: UserRole): string {
  switch (role) {
    case "instructor":
      return "/instructor/dashboard";
    case "admin":
      return "/admin/dashboard";
    default:
      return "/dashboard";
  }
}
