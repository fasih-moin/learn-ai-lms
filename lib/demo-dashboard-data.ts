import type { User } from "@/lib/types";

export type PendingInstructor = {
  id: string;
  name: string;
  email: string;
  expertise: string;
  appliedAt: string;
};

export type FlaggedItem = {
  id: string;
  type: "comment" | "submission";
  courseTitle: string;
  excerpt: string;
  reporter: string;
  createdAt: string;
  severity: "low" | "medium" | "high";
};

export const INSTRUCTOR_ENROLLMENT_TREND: { month: string; students: number }[] =
  [
    { month: "Jan", students: 820 },
    { month: "Feb", students: 940 },
    { month: "Mar", students: 1100 },
    { month: "Apr", students: 1280 },
    { month: "May", students: 1420 },
    { month: "Jun", students: 1560 },
  ];

export const INSTRUCTOR_ACTIVITIES: {
  id: string;
  message: string;
  time: string;
}[] = [
  {
    id: "a1",
    message: "12 new enrollments in Generative AI Bootcamp",
    time: "2h ago",
  },
  {
    id: "a2",
    message: "Review submitted for Module 4 project",
    time: "5h ago",
  },
  {
    id: "a3",
    message: "Quiz updated: Foundations checkpoint",
    time: "Yesterday",
  },
  {
    id: "a4",
    message: "Certificate batch issued for ML Foundations",
    time: "2d ago",
  },
];

export const ADMIN_USER_GROWTH: { week: string; users: number }[] = [
  { week: "W1", users: 2100 },
  { week: "W2", users: 2240 },
  { week: "W3", users: 2380 },
  { week: "W4", users: 2510 },
  { week: "W5", users: 2680 },
  { week: "W6", users: 2810 },
];

export const ADMIN_TOP_COURSES: { title: string; enrollments: number }[] = [
  { title: "Generative AI Bootcamp", enrollments: 12840 },
  { title: "Responsible AI for Leaders", enrollments: 15200 },
  { title: "ML Foundations", enrollments: 9320 },
  { title: "NLP for Product Teams", enrollments: 4102 },
  { title: "Deep Learning Fast Track", enrollments: 6102 },
];

export const MOCK_ADMIN_USERS: User[] = [
  {
    id: "u1",
    name: "Alex Morgan",
    email: "student@learnai.dev",
    role: "student",
    avatar: null,
    createdAt: "2025-11-02T10:00:00.000Z",
  },
  {
    id: "u2",
    name: "Jordan Lee",
    email: "instructor@learnai.dev",
    role: "instructor",
    avatar: null,
    createdAt: "2025-08-15T09:30:00.000Z",
  },
  {
    id: "u3",
    name: "Sam Rivera",
    email: "admin@learnai.dev",
    role: "admin",
    avatar: null,
    createdAt: "2024-05-01T12:00:00.000Z",
  },
  {
    id: "u4",
    name: "Taylor Kim",
    email: "taylor@example.com",
    role: "student",
    avatar: null,
    createdAt: "2026-01-20T16:45:00.000Z",
  },
];

export const MOCK_PENDING_INSTRUCTORS: PendingInstructor[] = [
  {
    id: "p1",
    name: "Riley Nguyen",
    email: "riley.nguyen@example.com",
    expertise: "Computer vision, edge deployment",
    appliedAt: "2026-05-12",
  },
  {
    id: "p2",
    name: "Casey Ortiz",
    email: "casey.ortiz@example.com",
    expertise: "LLM evals, safety red-teaming",
    appliedAt: "2026-05-11",
  },
  {
    id: "p3",
    name: "Morgan Patel",
    email: "morgan.patel@example.com",
    expertise: "Product analytics, experimentation",
    appliedAt: "2026-05-09",
  },
];

export const MOCK_FLAGGED: FlaggedItem[] = [
  {
    id: "f1",
    type: "comment",
    courseTitle: "Deep Learning Fast Track",
    excerpt:
      "Automated flag: possible contact information in thread reply.",
    reporter: "system",
    createdAt: "2026-05-13",
    severity: "medium",
  },
  {
    id: "f2",
    type: "submission",
    courseTitle: "Generative AI Bootcamp",
    excerpt: "Learner-reported: suspected pasted solution code.",
    reporter: "learner-4821",
    createdAt: "2026-05-12",
    severity: "high",
  },
  {
    id: "f3",
    type: "comment",
    courseTitle: "NLP for Product Teams",
    excerpt: "Spam pattern detected in discussion reply.",
    reporter: "system",
    createdAt: "2026-05-10",
    severity: "low",
  },
];

export const ANALYTICS_COMPLETION_SERIES: { label: string; rate: number }[] = [
  { label: "W1", rate: 62 },
  { label: "W2", rate: 68 },
  { label: "W3", rate: 71 },
  { label: "W4", rate: 74 },
  { label: "W5", rate: 77 },
  { label: "W6", rate: 79 },
];
