import Link from "next/link";
import Image from "next/image";
import {
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  MessageSquare,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollReveal } from "@/components/shared/ScrollReveal";
import { LandingFAQ } from "@/components/landing/LandingFAQ";

const features = [
  {
    title: "AI study copilot",
    body: "Summaries, quizzes, and recommendations tuned to how you actually learn.",
    icon: Brain,
  },
  {
    title: "Structured pathways",
    body: "Curriculum-style progression with clear milestones and checkpoints.",
    icon: BookOpen,
  },
  {
    title: "Progress you can trust",
    body: "Completion, streaks, and skills mapped to outcomes—not vanity metrics.",
    icon: BarChart3,
  },
  {
    title: "Instructor-ready",
    body: "Authoring, cohorts, and analytics built for serious teaching teams.",
    icon: Users,
  },
  {
    title: "Discussions that stick",
    body: "Threaded conversations alongside lessons so context never drifts away.",
    icon: MessageSquare,
  },
  {
    title: "Safety by design",
    body: "Guardrails for AI outputs with clear attribution and review workflows.",
    icon: Shield,
  },
];

export default function LandingPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.35),_transparent_55%)]" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-2 lg:items-center lg:py-28">
          <div className="max-w-xl space-y-8">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Learn with AI, teach with confidence
            </p>
            <div className="space-y-4">
              <h1 className="animate-fade-in-up font-jakarta text-4xl font-bold leading-tight tracking-tight opacity-0 sm:text-5xl lg:text-[3.25rem]">
                The modern LMS for AI-powered learning.
              </h1>
              <p className="animate-fade-in-up text-lg text-slate-300 opacity-0 [animation-delay:120ms]">
                LearnAI combines rigorous course design with practical AI tools so
                students move faster—and instructors stay in control.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 animate-fade-in-up opacity-0 [animation-delay:220ms]">
              <Button
                asChild
                size="lg"
                className="rounded-button bg-indigo-500 px-8 text-base hover:bg-indigo-400"
              >
                <Link href="/register">Get started</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-button border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                <Link href="/courses">Browse courses</Link>
              </Button>
            </div>
            <dl className="grid grid-cols-3 gap-4 border-t border-white/10 pt-8 text-sm text-slate-300">
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Learners
                </dt>
                <dd className="mt-1 font-jakarta text-2xl font-semibold text-white">
                  50k+
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Courses
                </dt>
                <dd className="mt-1 font-jakarta text-2xl font-semibold text-white">
                  320+
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-slate-400">
                  Satisfaction
                </dt>
                <dd className="mt-1 font-jakarta text-2xl font-semibold text-white">
                  4.9
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:mx-0">
            <div className="absolute -inset-4 rounded-card bg-gradient-to-tr from-indigo-500/40 via-transparent to-cyan-400/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-card border border-white/10 bg-navy-800/80 p-4 shadow-2xl shadow-indigo-900/40 backdrop-blur">
              <div className="mb-4 flex items-center justify-between text-xs text-slate-400">
                <span>Dashboard preview</span>
                <span className="rounded-badge bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                  Live sync
                </span>
              </div>
              <div className="space-y-3 rounded-button bg-navy-900/80 p-4">
                <div className="flex items-center justify-between">
                  <div className="h-2 w-24 rounded-full bg-slate-700" />
                  <div className="h-2 w-10 rounded-full bg-indigo-400" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-20 rounded-button bg-slate-800/80" />
                  <div className="h-20 rounded-button bg-slate-800/80" />
                </div>
                <div className="h-28 rounded-button bg-gradient-to-br from-indigo-500/30 to-slate-800/80" />
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="relative aspect-[4/3] overflow-hidden rounded-button bg-slate-800">
                  <Image
                    src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&h=300&fit=crop"
                    alt=""
                    fill
                    className="object-cover opacity-80"
                    sizes="200px"
                  />
                </div>
                <div className="relative aspect-[4/3] overflow-hidden rounded-button bg-slate-800">
                  <Image
                    src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=400&h=300&fit=crop"
                    alt=""
                    fill
                    className="object-cover opacity-80"
                    sizes="200px"
                  />
                </div>
                <div className="relative aspect-[4/3] overflow-hidden rounded-button bg-slate-800">
                  <Image
                    src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&h=300&fit=crop"
                    alt=""
                    fill
                    className="object-cover opacity-80"
                    sizes="200px"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-6 md:flex-row md:items-center">
          {[
            { label: "Avg. completion lift", value: "+34%" },
            { label: "Time to first milestone", value: "2.4× faster" },
            { label: "NPS from cohort programs", value: "72" },
          ].map((s) => (
            <div key={s.label} className="text-center md:text-left">
              <p className="font-jakarta text-3xl font-bold text-navy-900">
                {s.value}
              </p>
              <p className="mt-1 text-sm text-slate-600">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="bg-slate-50 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-jakarta text-3xl font-bold text-navy-900 sm:text-4xl">
              Everything you need to run serious programs
            </h2>
            <p className="mt-3 text-slate-600">
              From first lesson to certification, LearnAI keeps learners oriented
              and instructors informed.
            </p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <ScrollReveal key={f.title}>
                <Card className="h-full rounded-card border-slate-200 bg-white shadow-sm">
                  <CardContent className="min-h-[200px] space-y-4 p-6">
                    <div className="flex h-11 w-11 items-center justify-center rounded-button bg-indigo-100 text-indigo-600">
                      <f.icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-jakarta text-lg font-semibold text-navy-900">
                      {f.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-600">
                      {f.body}
                    </p>
                  </CardContent>
                </Card>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="bg-navy-900 py-20 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-jakarta text-3xl font-bold sm:text-4xl">
              How LearnAI works
            </h2>
            <p className="mt-3 text-slate-300">
              Three simple steps from signup to measurable skill growth.
            </p>
          </div>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Choose your path",
                body: "Browse the catalog or follow AI recommendations based on your goals.",
              },
              {
                step: "02",
                title: "Learn with structure",
                body: "Video, reading, and assessments sequenced so each lesson unlocks the next.",
              },
              {
                step: "03",
                title: "Prove outcomes",
                body: "Quizzes, projects, and certificates map progress to real capabilities.",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="relative rounded-card border border-white/10 bg-navy-800/60 p-6"
              >
                <span className="font-jakarta text-sm font-semibold text-indigo-300">
                  {s.step}
                </span>
                <h3 className="mt-3 font-jakarta text-xl font-semibold">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {s.body}
                </p>
                <CheckCircle2 className="absolute right-4 top-4 h-5 w-5 text-indigo-400/60" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <LandingFAQ />
    </>
  );
}
