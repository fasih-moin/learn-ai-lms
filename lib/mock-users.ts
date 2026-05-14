import type { User } from "@/lib/types";

const now = new Date().toISOString();

export const MOCK_USERS: Record<
  string,
  { password: string; user: User }
> = {
  "student@learnai.dev": {
    password: "password123",
    user: {
      id: "u-student-1",
      name: "Alex Morgan",
      email: "student@learnai.dev",
      role: "student",
      avatar: null,
      createdAt: now,
    },
  },
  "instructor@learnai.dev": {
    password: "password123",
    user: {
      id: "u-instructor-1",
      name: "Jordan Lee",
      email: "instructor@learnai.dev",
      role: "instructor",
      avatar: null,
      createdAt: now,
    },
  },
  "admin@learnai.dev": {
    password: "password123",
    user: {
      id: "u-admin-1",
      name: "Sam Rivera",
      email: "admin@learnai.dev",
      role: "admin",
      avatar: null,
      createdAt: now,
    },
  },
};
