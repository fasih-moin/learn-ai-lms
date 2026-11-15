import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileSettings } from "@/components/account/ProfileSettings";
import { getSessionUser } from "@/lib/get-session-user";
import { lmsFetch } from "@/lib/lms";
import type { InstructorApplication, Profile } from "@/lib/types";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const application =
    user.role === "student"
      ? ((
          await lmsFetch<{ application: InstructorApplication | null }>(
            "/api/instructor-applications/me/",
          )
        ).data?.application ?? null)
      : null;

  // Demo-mode users carry only the base fields; fill the rest with defaults.
  const profile: Profile = {
    headline: "",
    bio: "",
    notifyDigest: true,
    notifyDeadlines: true,
    notifyMarketing: false,
    ...user,
  };

  return <ProfileSettings profile={profile} application={application} />;
}
