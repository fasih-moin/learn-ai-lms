import type { User } from "@/lib/types";
import { MOCK_USERS } from "@/lib/mock-users";

const extra: Record<string, { password: string; user: User }> = {};

export function getAuthEntry(email: string) {
  const key = email.toLowerCase();
  return MOCK_USERS[key] ?? extra[key];
}

export function registerDemoUser(
  email: string,
  password: string,
  name: string,
): User {
  const key = email.toLowerCase();
  if (MOCK_USERS[key] || extra[key]) {
    throw new Error("Email already registered");
  }
  const user: User = {
    id: `u-${crypto.randomUUID()}`,
    name,
    email: key,
    role: "student",
    avatar: null,
    createdAt: new Date().toISOString(),
  };
  extra[key] = { password, user };
  return user;
}
