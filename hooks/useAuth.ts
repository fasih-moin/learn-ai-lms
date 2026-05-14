"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { nextApi } from "@/lib/api";
import { dashboardPathForRole } from "@/lib/auth";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/lib/types";

export function useAuth() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const setUser = useAuthStore((s) => s.setUser);
  const setHydrated = useAuthStore((s) => s.setHydrated);
  const clear = useAuthStore((s) => s.clear);

  const refresh = useCallback(async () => {
    try {
      const { data } = await nextApi.get<{ user: User | null }>("/api/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setHydrated(true);
    }
  }, [setHydrated, setUser]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      const { data } = await nextApi.post<{ user: User }>("/api/auth/login", {
        email,
        password,
      });
      setUser(data.user);
      router.push(dashboardPathForRole(data.user.role));
      router.refresh();
    },
    [router, setUser],
  );

  const register = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const { data } = await nextApi.post<{ user: User }>(
        "/api/auth/register",
        payload,
      );
      setUser(data.user);
      router.push(dashboardPathForRole(data.user.role));
      router.refresh();
    },
    [router, setUser],
  );

  const logout = useCallback(async () => {
    await nextApi.post("/api/auth/logout");
    clear();
    router.push("/");
    router.refresh();
  }, [clear, router]);

  return { user, hydrated, login, register, logout, refresh };
}
