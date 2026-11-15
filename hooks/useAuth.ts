"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { nextApi } from "@/lib/api";
import { dashboardPathForRole } from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/lib/types";

// Many components call useAuth() on the same page; share one /api/auth/me
// request between them instead of firing one each.
let inflight: Promise<User | null> | null = null;

function fetchSessionUser(): Promise<User | null> {
  inflight ??= nextApi
    .get<{ user: User | null }>("/api/auth/me")
    .then((res) => res.data.user)
    .catch(() => null)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function useAuth() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setUser = useAuthStore((s) => s.setUser);
  const setHydrated = useAuthStore((s) => s.setHydrated);
  const clear = useAuthStore((s) => s.clear);

  const refresh = useCallback(async () => {
    const next = await fetchSessionUser();
    setUser(next);
    setHydrated(true);
    return next;
  }, [setHydrated, setUser]);

  useEffect(() => {
    if (!useAuthStore.getState().hydrated) void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await nextApi.post<{ user: User }>("/api/auth/login", {
        email,
        password,
      });
      setUser(data.user);
      setHydrated(true);
      router.push(dashboardPathForRole(data.user.role));
      router.refresh();
    },
    [router, setHydrated, setUser],
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const { data } = await nextApi.post<{ user: User }>("/api/auth/register", payload);
      setUser(data.user);
      setHydrated(true);
      router.push(dashboardPathForRole(data.user.role));
      router.refresh();
    },
    [router, setHydrated, setUser],
  );

  const logout = useCallback(async () => {
    try {
      await nextApi.post("/api/auth/logout");
    } finally {
      clear();
      router.push("/");
      router.refresh();
    }
  }, [clear, router]);

  return { user, hydrated, login, register, logout, refresh, setUser };
}
