"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { formatDate, initials } from "@/lib/format";
import type { InstructorApplication, Profile } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(150),
  headline: z.string().max(120, "Keep it under 120 characters."),
  bio: z.string().max(500, "Keep it under 500 characters."),
  avatar: z.string().url("Enter a full image URL (https://…).").or(z.literal("")),
});

const securitySchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords must match.",
    path: ["confirmPassword"],
  });

const applicationSchema = z.object({
  expertise: z.string().trim().min(3, "Tell us what you would teach.").max(200),
  motivation: z.string().max(2000),
});

type ProfileValues = z.infer<typeof profileSchema>;
type SecurityValues = z.infer<typeof securitySchema>;
type ApplicationValues = z.infer<typeof applicationSchema>;
type NotifyKey = "notifyDigest" | "notifyDeadlines" | "notifyMarketing";

function Saved({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm text-emerald-700" role="status">
      <CheckCircle2 className="h-4 w-4" />
      {text}
    </span>
  );
}

function InstructorApplicationCard({ initial }: { initial: InstructorApplication | null }) {
  const [application, setApplication] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: { expertise: "", motivation: "" },
  });

  async function onSubmit(values: ApplicationValues) {
    setError(null);
    try {
      const { data } = await nextApi.post<{ application: InstructorApplication }>(
        "/api/lms/instructor-applications/me",
        values,
      );
      setApplication(data.application);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not submit your application."));
    }
  }

  const canApply = !application || application.status === "rejected";

  return (
    <Card className="rounded-card border-slate-200 shadow-sm">
      <CardHeader>
        <CardTitle className="font-jakarta text-lg">Teach on LearnAI</CardTitle>
        <CardDescription>
          Apply to become an instructor. An admin reviews every application.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {application ? (
          <p className="rounded-button border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            {application.status === "pending" ? (
              <>
                Your application ({application.expertise}) was submitted on{" "}
                {formatDate(application.appliedAt)} and is waiting for review.
              </>
            ) : application.status === "approved" ? (
              <>Your application was approved. Log out and back in to open the instructor console.</>
            ) : (
              <>Your last application was not approved. You are welcome to apply again.</>
            )}
          </p>
        ) : null}
        {canApply ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="max-w-xl space-y-4">
              <FormField
                control={form.control}
                name="expertise"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Area of expertise</FormLabel>
                    <FormControl>
                      <Input
                        className="rounded-button"
                        placeholder="e.g. LLM evaluation, computer vision"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="motivation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Why do you want to teach? (optional)</FormLabel>
                    <FormControl>
                      <Textarea rows={3} className="rounded-card" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {error ? <p className="text-sm text-danger">{error}</p> : null}
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="rounded-button bg-indigo-500 hover:bg-indigo-400"
              >
                {form.formState.isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Submit application
              </Button>
            </form>
          </Form>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function ProfileSettings({
  profile: initialProfile,
  application,
}: {
  profile: Profile;
  application: InstructorApplication | null;
}) {
  const { setUser } = useAuth();
  const [profile, setProfile] = useState(initialProfile);
  const [profileSaved, setProfileSaved] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [notifyError, setNotifyError] = useState<string | null>(null);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile.name,
      headline: profile.headline ?? "",
      bio: profile.bio ?? "",
      avatar: profile.avatar ?? "",
    },
  });

  const securityForm = useForm<SecurityValues>({
    resolver: zodResolver(securitySchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  // Hide "Saved" as soon as the user edits again.
  useEffect(() => {
    const sub = profileForm.watch(() => setProfileSaved(false));
    return () => sub.unsubscribe();
  }, [profileForm]);

  async function onProfileSubmit(values: ProfileValues) {
    setProfileError(null);
    try {
      const { data } = await nextApi.patch<{ user: Profile }>("/api/lms/auth/me", {
        ...values,
        avatar: values.avatar || null,
      });
      setProfile(data.user);
      setUser(data.user);
      setProfileSaved(true);
    } catch (err) {
      setProfileError(apiErrorMessage(err, "Could not save your profile."));
    }
  }

  async function onSecuritySubmit(values: SecurityValues) {
    setPasswordSaved(false);
    try {
      await nextApi.post("/api/lms/auth/password/change", {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      securityForm.reset();
      setPasswordSaved(true);
    } catch (err) {
      securityForm.setError("root", {
        message: apiErrorMessage(err, "Could not update your password."),
      });
    }
  }

  async function toggle(key: NotifyKey, value: boolean) {
    const previous = profile;
    setNotifyError(null);
    setProfile({ ...profile, [key]: value });
    try {
      const { data } = await nextApi.patch<{ user: Profile }>("/api/lms/auth/me", {
        [key]: value,
      });
      setProfile(data.user);
    } catch (err) {
      setProfile(previous);
      setNotifyError(apiErrorMessage(err, "Could not save that preference."));
    }
  }

  const preferences: { key: NotifyKey; title: string; body: string }[] = [
    {
      key: "notifyDigest",
      title: "Weekly digest",
      body: "Progress summary and suggested next lessons.",
    },
    {
      key: "notifyDeadlines",
      title: "Learning reminders",
      body: "Nudges when a course has been idle for a while.",
    },
    {
      key: "notifyMarketing",
      title: "Product updates",
      body: "New features and tips from LearnAI.",
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Profile & settings
        </h1>
        <p className="mt-2 text-slate-600">
          Update how you appear to others and control your account.
        </p>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-card bg-slate-100 p-1 sm:w-auto">
          <TabsTrigger value="profile" className="rounded-button">
            Profile
          </TabsTrigger>
          <TabsTrigger value="security" className="rounded-button">
            Security
          </TabsTrigger>
          <TabsTrigger value="notifications" className="rounded-button">
            Notifications
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6 space-y-6">
          <Card className="rounded-card border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="font-jakarta text-lg">Public profile</CardTitle>
              <CardDescription>
                Shown on discussions{profile.role === "instructor" ? " and your course pages" : ""}.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <Avatar className="h-24 w-24 shrink-0 border-2 border-slate-200">
                {profile.avatar ? <AvatarImage src={profile.avatar} alt="" /> : null}
                <AvatarFallback className="bg-indigo-100 text-xl text-indigo-700">
                  {initials(profile.name)}
                </AvatarFallback>
              </Avatar>
              <Form {...profileForm}>
                <form
                  onSubmit={profileForm.handleSubmit(onProfileSubmit)}
                  className="min-w-0 flex-1 space-y-4"
                >
                  <FormField
                    control={profileForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Display name</FormLabel>
                        <FormControl>
                          <Input className="rounded-button" autoComplete="name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="headline"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Headline</FormLabel>
                        <FormControl>
                          <Input
                            className="rounded-button"
                            placeholder="What are you learning toward?"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bio</FormLabel>
                        <FormControl>
                          <Textarea rows={4} className="min-h-[100px] rounded-card" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="avatar"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Photo URL</FormLabel>
                        <FormControl>
                          <Input
                            className="rounded-button"
                            placeholder="https://…"
                            inputMode="url"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Link to an image hosted elsewhere. Leave empty to use your initials.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="space-y-2">
                    <Label htmlFor="profile-email-readonly">Email</Label>
                    <Input
                      id="profile-email-readonly"
                      className="rounded-button"
                      value={profile.email}
                      disabled
                      readOnly
                    />
                    <p className="text-[0.8rem] text-muted-foreground">
                      Your email is your login and cannot be changed here.
                    </p>
                  </div>
                  {profileError ? <p className="text-sm text-danger">{profileError}</p> : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="submit"
                      disabled={profileForm.formState.isSubmitting}
                      className="rounded-button bg-indigo-500 hover:bg-indigo-400"
                    >
                      {profileForm.formState.isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving…
                        </>
                      ) : (
                        "Save profile"
                      )}
                    </Button>
                    {profileSaved ? <Saved text="Profile saved" /> : null}
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>

          {profile.role === "student" ? (
            <InstructorApplicationCard initial={application} />
          ) : null}
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <Card className="rounded-card border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="font-jakarta text-lg">Password</CardTitle>
              <CardDescription>Choose a password you do not use anywhere else.</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...securityForm}>
                <form
                  onSubmit={securityForm.handleSubmit(onSecuritySubmit)}
                  className="max-w-md space-y-4"
                >
                  {(
                    [
                      ["currentPassword", "Current password", "current-password"],
                      ["newPassword", "New password", "new-password"],
                      ["confirmPassword", "Confirm new password", "new-password"],
                    ] as const
                  ).map(([name, label, autoComplete]) => (
                    <FormField
                      key={name}
                      control={securityForm.control}
                      name={name}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{label}</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              className="rounded-button"
                              autoComplete={autoComplete}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}
                  {securityForm.formState.errors.root ? (
                    <p className="text-sm text-danger">
                      {securityForm.formState.errors.root.message}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="submit"
                      disabled={securityForm.formState.isSubmitting}
                      className="rounded-button bg-indigo-500 hover:bg-indigo-400"
                    >
                      {securityForm.formState.isSubmitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : null}
                      Update password
                    </Button>
                    {passwordSaved ? <Saved text="Password updated" /> : null}
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6">
          <Card className="rounded-card border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="font-jakarta text-lg">Email preferences</CardTitle>
              <CardDescription>
                Saved to your account as soon as you flip a switch.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {preferences.map((pref, i) => (
                <div key={pref.key} className="space-y-6">
                  {i > 0 ? <Separator /> : null}
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-navy-900">{pref.title}</p>
                      <p className="text-sm text-slate-600">{pref.body}</p>
                    </div>
                    <Switch
                      aria-label={pref.title}
                      checked={profile[pref.key]}
                      onCheckedChange={(value) => void toggle(pref.key, value)}
                    />
                  </div>
                </div>
              ))}
              {notifyError ? <p className="text-sm text-danger">{notifyError}</p> : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
