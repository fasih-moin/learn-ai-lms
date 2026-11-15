"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2, Mail } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const schema = z.object({
  email: z.string().email("Enter a valid email."),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [done, setDone] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  async function onSubmit(data: FormValues) {
    try {
      await nextApi.post("/api/lms/auth/password/reset", { email: data.email });
      setDone(true);
    } catch (err) {
      form.setError("root", {
        message: apiErrorMessage(err, "Could not send the reset email. Please try again."),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-jakarta text-2xl font-bold text-navy-900">Reset password</h2>
        <p className="mt-2 text-sm text-slate-600">
          Enter your account email and we will send you a link to choose a new password.
        </p>
      </div>
      {done ? (
        <Card className="rounded-card border-emerald-200 bg-emerald-50/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-jakarta text-lg text-emerald-900">
              <Mail className="h-5 w-5" />
              Check your inbox
            </CardTitle>
            <CardDescription className="text-emerald-900/90">
              If an account exists for that email, a reset link is on its way. It expires in one hour.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="rounded-button">
              <Link href="/login">Return to log in</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      className="rounded-button"
                      autoComplete="email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {form.formState.errors.root ? (
              <p className="text-sm text-danger">{form.formState.errors.root.message}</p>
            ) : null}
            <Button
              type="submit"
              className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending…
                </>
              ) : (
                "Send reset link"
              )}
            </Button>
          </form>
        </Form>
      )}
      <p className="text-center text-sm text-slate-600">
        <Link href="/login" className="font-medium text-indigo-600 hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
