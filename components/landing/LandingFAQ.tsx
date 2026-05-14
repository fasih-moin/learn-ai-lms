"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Is LearnAI only for technical teams?",
    a: "No. We support both deeply technical AI engineering tracks and leadership-focused responsible AI programs.",
  },
  {
    q: "How do AI features work without replacing instructors?",
    a: "AI tools are scoped to study aids—summaries, quizzes, and recommendations—while instructors retain full editorial control.",
  },
  {
    q: "Can we host private cohorts?",
    a: "Yes. Enterprise-style cohorts, SSO, and private catalogs are planned as backend capabilities ship.",
  },
  {
    q: "What does certification mean here?",
    a: "Certificates reflect completion of structured assessments and projects tied to stated learning outcomes.",
  },
];

export function LandingFAQ() {
  return (
    <section id="faq" className="bg-white py-20">
      <div className="mx-auto max-w-3xl px-6">
        <div className="text-center">
          <h2 className="font-jakarta text-3xl font-bold text-navy-900 sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-slate-600">
            Quick answers for program owners and learners evaluating LearnAI.
          </p>
        </div>
        <Accordion type="single" collapsible className="mt-10 space-y-3">
          {faqs.map((item, i) => (
            <AccordionItem
              key={item.q}
              value={`faq-${i}`}
              className="rounded-card border border-slate-200 px-4"
            >
              <AccordionTrigger className="text-left font-jakarta font-medium text-navy-900 hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-slate-600">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
