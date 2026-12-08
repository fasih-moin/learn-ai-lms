"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CheckCircle2, Loader2 } from "lucide-react";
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

const schema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string().min(1, "Confirm your password."),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });

type Values = z.infer<typeof schema>;

export function ResetPasswordForm({ uid, token }: { uid: string; token: string }) {
  const [done, setDone] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  async function onSubmit(values: Values) {
    try {
      await nextApi.post("/api/lms/auth/password/reset/confirm", {
        uid,
        token,
        password: values.password,
      });
      setDone(true);
    } catch (err) {
      form.setError("root", {
        message: apiErrorMessage(err, "Could not reset your password. Please try again."),
      });
    }
  }

  if (done) {
    return (
      <div className="space-y-4 rounded-card border border-emerald-200 bg-emerald-50/80 p-6">
        <p className="flex items-center gap-2 font-jakarta text-lg font-semibold text-emerald-900">
          <CheckCircle2 className="h-5 w-5" />
          Password updated
        </p>
        <p className="text-sm text-emerald-900/90">You can now log in with your new password.</p>
        <Button asChild className="rounded-button bg-indigo-500 hover:bg-indigo-400">
          <Link href="/login">Log in</Link>
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="password"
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
          control={form.control}
          name="confirm"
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
        {form.formState.errors.root ? (
          <p className="text-sm text-danger">{form.formState.errors.root.message}</p>
        ) : null}
        <Button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="w-full rounded-button bg-indigo-500 hover:bg-indigo-400"
        >
          {form.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Update password
        </Button>
      </form>
    </Form>
  );
}
