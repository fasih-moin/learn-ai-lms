"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, Camera } from "lucide-react";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";

const profileSchema = z.object({
  name: z.string().min(2),
  headline: z.string().max(120).optional().or(z.literal("")),
  bio: z.string().max(500).optional().or(z.literal("")),
});

const securitySchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8),
    confirmPassword: z.string().min(8),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords must match.",
    path: ["confirmPassword"],
  });

type ProfileValues = z.infer<typeof profileSchema>;
type SecurityValues = z.infer<typeof securitySchema>;

export function ProfileSettings() {
  const { user, hydrated } = useAuth();
  const [digest, setDigest] = useState(true);
  const [deadlines, setDeadlines] = useState(true);
  const [marketing, setMarketing] = useState(false);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", headline: "", bio: "" },
  });

  const securityForm = useForm<SecurityValues>({
    resolver: zodResolver(securitySchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (!user) return;
    profileForm.reset({
      name: user.name,
      headline: "Product-minded learner",
      bio: "Building practical AI skills for work.",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- form reset when user session is known
  }, [user]);

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }

  if (!user) return null;

  function onProfileSubmit(data: ProfileValues) {
    void data.name;
  }

  function onSecuritySubmit(data: SecurityValues) {
    void data.newPassword;
    securityForm.reset();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Profile & settings
        </h1>
        <p className="mt-2 text-slate-600">
          Update how you appear to instructors and control notifications.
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
                Avatar upload will use Cloudinary once configured.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="flex flex-col items-center gap-3">
                <Avatar className="h-24 w-24 border-2 border-slate-200">
                  <AvatarFallback className="bg-indigo-100 text-xl text-indigo-700">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-button"
                  disabled
                >
                  <Camera className="h-4 w-4" />
                  Change photo
                </Button>
              </div>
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
                          <Input className="rounded-button" {...field} />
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
                          <Textarea
                            rows={4}
                            className="min-h-[100px] rounded-card"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Visible on discussions and cohort rosters.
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
                      value={user.email}
                      disabled
                      readOnly
                    />
                    <p className="text-[0.8rem] text-muted-foreground">
                      Email changes require support in this demo.
                    </p>
                  </div>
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
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <Card className="rounded-card border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="font-jakarta text-lg">Password</CardTitle>
              <CardDescription>
                Password updates will call your Django endpoint when wired.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...securityForm}>
                <form
                  onSubmit={securityForm.handleSubmit(onSecuritySubmit)}
                  className="max-w-md space-y-4"
                >
                  <FormField
                    control={securityForm.control}
                    name="currentPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            className="rounded-button"
                            autoComplete="current-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={securityForm.control}
                    name="newPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>New password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            className="rounded-button"
                            autoComplete="new-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={securityForm.control}
                    name="confirmPassword"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirm new password</FormLabel>
                        <FormControl>
                          <Input
                            type="password"
                            className="rounded-button"
                            autoComplete="new-password"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="rounded-button bg-indigo-500 hover:bg-indigo-400"
                  >
                    Update password
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-6">
          <Card className="rounded-card border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="font-jakarta text-lg">Email & activity</CardTitle>
              <CardDescription>Choose what we notify you about.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-navy-900">Weekly digest</p>
                  <p className="text-sm text-slate-600">
                    Progress summary and suggested next lessons.
                  </p>
                </div>
                <Switch checked={digest} onCheckedChange={setDigest} />
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-navy-900">Deadline reminders</p>
                  <p className="text-sm text-slate-600">Quizzes and project due dates.</p>
                </div>
                <Switch checked={deadlines} onCheckedChange={setDeadlines} />
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-navy-900">Product updates</p>
                  <p className="text-sm text-slate-600">New features and tips from LearnAI.</p>
                </div>
                <Switch checked={marketing} onCheckedChange={setMarketing} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
