import axios, { type AxiosError } from "axios";

/**
 * Same-origin client for Next.js `app/api/*` routes. The browser never talks
 * to Django directly: `/api/lms/*` proxies to it with the httpOnly session.
 */
export const nextApi = axios.create({
  baseURL: "",
  timeout: 120_000,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

nextApi.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    const url = err.config?.url ?? "";
    // A 401 from the auth endpoints is an ordinary "wrong password" answer —
    // only bounce to the login page when an established session has expired.
    const isAuthCall = url.startsWith("/api/auth/");
    if (
      typeof window !== "undefined" &&
      err.response?.status === 401 &&
      !isAuthCall &&
      !window.location.pathname.startsWith("/login")
    ) {
      window.location.href = "/login";
    }
    return Promise.reject(err);
  },
);

/** Best human-readable message for a failed `nextApi` call. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: unknown } | undefined;
    if (typeof data?.error === "string" && data.error) return data.error;
    if (!err.response) return "Network error. Check your connection and try again.";
  }
  return fallback;
}
