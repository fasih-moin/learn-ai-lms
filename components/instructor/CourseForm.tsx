"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { apiErrorMessage, nextApi } from "@/lib/api";
import type { Course } from "@/lib/types";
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
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(255),
  slug: z
    .string()
    .trim()
    .min(2, "Slug is required.")
    .max(200)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens."),
  description: z.string().trim().min(10, "Add a longer description."),
  category: z.string().trim().min(2, "Category is required.").max(120),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  price: z.coerce.number().int("Whole dollars only.").min(0),
  isFree: z.boolean(),
  status: z.enum(["draft", "published"]),
  thumbnailUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Enter a full http(s) URL."),
  /** One outcome per line in the textarea. */
  learningOutcomes: z
    .string()
    .refine(
      (v) => splitLines(v).length <= 12,
      "Up to 12 outcomes.",
    )
    .refine(
      (v) => splitLines(v).every((line) => line.length <= 200),
      "Keep each outcome under 200 characters.",
    ),
});

export type CourseFormValues = z.infer<typeof schema>;

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 80);
}

const LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

function courseToDefaults(course: Course): CourseFormValues {
  const level = (LEVELS as readonly string[]).includes(course.level)
    ? (course.level as CourseFormValues["level"])
    : "Beginner";
  return {
    title: course.title,
    slug: course.slug,
    description: course.description,
    category: course.category,
    level,
    price: course.price,
    isFree: course.isFree,
    status: course.status,
    thumbnailUrl: course.thumbnail ?? "",
    learningOutcomes: (course.learningOutcomes ?? []).join("\n"),
  };
}

const EMPTY: CourseFormValues = {
  title: "",
  slug: "",
  description: "",
  category: "",
  level: "Beginner",
  price: 0,
  isFree: true,
  status: "draft",
  thumbnailUrl: "",
  learningOutcomes: "",
};

const SELECT_CLASS =
  "flex h-9 w-full rounded-button border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

export function CourseForm({
  mode,
  course,
}: {
  mode: "create" | "edit";
  course?: Course;
}) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const form = useForm<CourseFormValues>({
    resolver: zodResolver(schema),
    defaultValues: mode === "edit" && course ? courseToDefaults(course) : EMPTY,
  });
  const isFree = form.watch("isFree");
  const hasLessons = (course?.lessons.length ?? 0) > 0;

  async function onSubmit(values: CourseFormValues) {
    setSubmitError(null);
    setSaved(false);
    const payload = {
      ...values,
      price: values.isFree ? 0 : values.price,
      learningOutcomes: splitLines(values.learningOutcomes),
    };
    try {
      if (mode === "create") {
        const res = await nextApi.post<Course>("/api/lms/instructor/courses", payload);
        router.push(`/instructor/courses/${res.data.slug}/edit?created=1`);
        router.refresh();
        return;
      }
      if (!course) return;
      const res = await nextApi.patch<Course>(
        `/api/lms/instructor/courses/${course.slug}`,
        payload,
      );
      if (res.data.slug !== course.slug) {
        router.replace(`/instructor/courses/${res.data.slug}/edit`);
      }
      form.reset(courseToDefaults(res.data));
      setSaved(true);
      router.refresh();
    } catch (err) {
      setSubmitError(apiErrorMessage(err, "Could not save the course. Try again."));
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <div className="grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input
                    className="rounded-button"
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      if (!slugTouched) {
                        form.setValue("slug", slugify(e.target.value), {
                          shouldValidate: form.formState.isSubmitted,
                        });
                      }
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>URL slug</FormLabel>
                <FormControl>
                  <Input
                    className="rounded-button"
                    placeholder="my-course"
                    {...field}
                    onChange={(e) => {
                      setSlugTouched(true);
                      field.onChange(e);
                    }}
                  />
                </FormControl>
                <FormDescription>
                  Used in /courses/&lt;slug&gt;
                  {mode === "edit" ? ". Changing it breaks links already shared." : ""}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows={5} className="min-h-[120px] rounded-card" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <FormControl>
                  <Input className="rounded-button" placeholder="Machine Learning" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="level"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Level</FormLabel>
                <FormControl>
                  <select className={SELECT_CLASS} {...field}>
                    {LEVELS.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="thumbnailUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Cover image URL</FormLabel>
              <FormControl>
                <Input
                  className="rounded-button"
                  placeholder="https://images.unsplash.com/…"
                  inputMode="url"
                  {...field}
                />
              </FormControl>
              <FormDescription>Optional. A 16:9 image works best.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="learningOutcomes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>What learners will be able to do</FormLabel>
              <FormControl>
                <Textarea
                  rows={4}
                  className="rounded-card"
                  placeholder={"Train a classifier with scikit-learn\nExplain overfitting"}
                  {...field}
                />
              </FormControl>
              <FormDescription>One outcome per line, up to 12.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="isFree"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-3 space-y-0 rounded-card border border-slate-200 p-4">
                <FormControl>
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                </FormControl>
                <div>
                  <FormLabel className="!mt-0">Free course</FormLabel>
                  <FormDescription>Learners enroll at no charge.</FormDescription>
                </div>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price (USD)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    className="rounded-button"
                    disabled={isFree}
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Shown on the course page. Checkout is not built yet, so enrolling is
                  free either way.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <FormControl>
                <select
                  className={SELECT_CLASS}
                  disabled={mode === "create"}
                  {...field}
                >
                  <option value="draft">Draft (only you can see it)</option>
                  <option value="published" disabled={!hasLessons && course?.status !== "published"}>
                    Published (listed in the catalog)
                  </option>
                </select>
              </FormControl>
              <FormDescription>
                {mode === "create"
                  ? "New courses start as drafts. Add lessons, then publish."
                  : hasLessons
                    ? "Publishing lists the course in the catalog."
                    : "Add at least one lesson before publishing."}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {submitError ? (
          <p role="alert" className="text-sm text-red-600">
            {submitError}
          </p>
        ) : null}
        {saved && !form.formState.isDirty ? (
          <p role="status" className="text-sm text-emerald-700">
            Changes saved.
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            className="rounded-button bg-indigo-500 hover:bg-indigo-400"
          >
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : mode === "create" ? (
              "Create course"
            ) : (
              "Save changes"
            )}
          </Button>
          {mode === "create" ? (
            <Button
              type="button"
              variant="outline"
              className="rounded-button"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
          ) : null}
        </div>
      </form>
    </Form>
  );
}
