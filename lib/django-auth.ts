import type { Profile } from "@/lib/types";
import { getBackendBaseUrl } from "@/lib/backend-config";

export type DjangoResult<T> = { data: T | null; status: number; error?: string };

/** Turn a DRF error body into one human-readable sentence. */
function formatDjangoError(parsed: unknown, status: number): string {
  if (typeof parsed === "string" && parsed) return parsed;
  if (parsed && typeof parsed === "object") {
    const o = parsed as Record<string, unknown>;
    if (typeof o.error === "string") return o.error;
    if (typeof o.detail === "string") return o.detail;
    if (Array.isArray(o.non_field_errors) && o.non_field_errors[0]) {
      return String(o.non_field_errors[0]);
    }
    // First field-level validation message, e.g. {"slug": ["Already in use."]}.
    for (const val of Object.values(o)) {
      if (Array.isArray(val) && typeof val[0] === "string") return val[0];
      if (typeof val === "string") return val;
    }
  }
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "You do not have permission to do that.";
  if (status === 404) return "Not found.";
  if (status === 429) return "Too many attempts. Please wait a minute and try again.";
  return `Request failed (${status})`;
}

type AuthPayload = {
  user: Profile;
  access: string;
  refresh: string;
};

type MePayload = { user: Profile };
type RefreshPayload = { access: string };

export async function djangoFetch<T>(
  path: string,
  init?: RequestInit & { accessToken?: string },
): Promise<DjangoResult<T>> {
  const base = getBackendBaseUrl();
  if (!base) {
    return { data: null, status: 503, error: "Backend not configured" };
  }

  const { accessToken, headers: initHeaders, ...rest } = init ?? {};
  const headers = new Headers(initHeaders);
  if (!headers.has("Content-Type") && rest.body) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  try {
    const res = await fetch(`${base}${path}`, {
      ...rest,
      headers,
      cache: "no-store",
    });
    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text) as unknown;
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      return {
        data: null,
        status: res.status,
        error: formatDjangoError(parsed, res.status),
      };
    }
    return { data: parsed as T, status: res.status };
  } catch {
    return { data: null, status: 503, error: "Could not reach the API." };
  }
}

export function djangoRegister(body: { name: string; email: string; password: string }) {
  return djangoFetch<AuthPayload>("/api/auth/register/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function djangoLogin(body: { email: string; password: string }) {
  return djangoFetch<AuthPayload>("/api/auth/login/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function djangoMe(accessToken: string) {
  return djangoFetch<MePayload>("/api/auth/me/", { method: "GET", accessToken });
}

export function djangoRefresh(refreshToken: string) {
  return djangoFetch<RefreshPayload>("/api/auth/token/refresh/", {
    method: "POST",
    body: JSON.stringify({ refresh: refreshToken }),
  });
}

export async function djangoLogout(accessToken: string): Promise<void> {
  await djangoFetch("/api/auth/logout/", { method: "POST", accessToken });
}

/**
 * Server-side request to Django on behalf of the current visitor.
 *
 * Sends the access token when there is one (anonymous otherwise) and retries
 * once with a refreshed token on 401. `middleware.ts` normally refreshes
 * before we get here; this covers tokens that expire mid-request.
 */
export async function djangoFetchAuth<T>(
  path: string,
  init?: RequestInit,
  options: { requireAuth?: boolean } = {},
): Promise<DjangoResult<T>> {
  const { getAuthTokens, setAuthTokens } = await import("@/lib/auth-cookies");
  const { access, refresh } = await getAuthTokens();
  const requireAuth = options.requireAuth ?? true;
  if (!access && !refresh) {
    if (requireAuth) return { data: null, status: 401, error: "Not authenticated" };
    return djangoFetch<T>(path, init);
  }

  let result = access
    ? await djangoFetch<T>(path, { ...init, accessToken: access })
    : ({ data: null, status: 401 } as DjangoResult<T>);

  if (result.status === 401 && refresh) {
    const refreshed = await djangoRefresh(refresh);
    if (refreshed.data?.access) {
      await setAuthTokens(refreshed.data.access, refresh);
      result = await djangoFetch<T>(path, {
        ...init,
        accessToken: refreshed.data.access,
      });
    }
  }
  // A dead session should not hide public content.
  if (result.status === 401 && !requireAuth) {
    return djangoFetch<T>(path, init);
  }
  return result;
}

/** Resolve the current user via Django (null when signed out or expired). */
export async function resolveSessionUser(): Promise<{ user: Profile | null }> {
  const result = await djangoFetchAuth<MePayload>("/api/auth/me/");
  return { user: result.data?.user ?? null };
}
