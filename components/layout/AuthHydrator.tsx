"use client";

import { useEffect } from "react";
import type { User } from "@/lib/types";
import { useAuthStore } from "@/stores/auth-store";

/** Seeds the client auth store with the user the server already resolved. */
export function AuthHydrator({ user }: { user: User | null }) {
  useEffect(() => {
    useAuthStore.setState({ user, hydrated: true });
  }, [user]);
  return null;
}
