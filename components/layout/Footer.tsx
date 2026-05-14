import Link from "next/link";

const links = [
  { href: "/courses", label: "Courses" },
  { href: "/#features", label: "Features" },
  { href: "/#how", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-jakarta text-lg font-semibold text-navy-900">
            LearnAI
          </p>
          <p className="mt-2 max-w-sm text-sm text-slate-600">
            An AI-native learning platform for modern teams and ambitious
            learners.
          </p>
        </div>
        <nav className="flex flex-wrap gap-6 text-sm text-slate-600">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="hover:text-indigo-500"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} LearnAI. All rights reserved.
      </div>
    </footer>
  );
}
