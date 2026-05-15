import type { User } from "@/lib/types";
import { getBackendBaseUrl } from "@/lib/backend-config";

function formatDjangoError(parsed: unknown, status: number): string {
  if (typeof parsed === "string") return parsed;
  if (parsed && typeof parsed === "object") {
    const o = parsed as Record<string, unknown>;
    if (typeof o.error === "string") return o.error;
    if (typeof o.detail === "string") return o.detail;
    if (Array.isArray(o.non_field_errors) && o.non_field_errors[0]) {
      return String(o.non_field_errors[0]);
    }
    for (const key of ["email", "password", "name"]) {
      const val = o[key];
      if (Array.isArray(val) && val[0]) return String(val[0]);
    }
  }
  return status === 401 ? "Invalid email or password." : `Request failed (${status})`;
}

type AuthPayload = {
  user: User;
  access: string;
  refresh: string;
};

type MePayload = {
  user: User;
};

type RefreshPayload = {
  access: string;
};

async function djangoFetch<T>(
  path: string,
  init?: RequestInit & { accessToken?: string },
): Promise<{ data: T | null; status: number; error?: string }> {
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
      const message = formatDjangoError(parsed, res.status);
      return { data: null, status: res.status, error: message };
    }

    return { data: parsed as T, status: res.status };
  } catch {
    return { data: null, status: 503, error: "Could not reach the API." };
  }
}

export async function djangoRegister(body: {
  name: string;
  email: string;
  password: string;
}): Promise<{ data: AuthPayload | null; status: number; error?: string }> {
  return djangoFetch<AuthPayload>("/api/auth/register/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function djangoLogin(body: {
  email: string;
  password: string;
}): Promise<{ data: AuthPayload | null; status: number; error?: string }> {
  return djangoFetch<AuthPayload>("/api/auth/login/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function djangoMe(
  accessToken: string,
): Promise<{ data: MePayload | null; status: number }> {
  return djangoFetch<MePayload>("/api/auth/me/", {
    method: "GET",
    accessToken,
  });
}

export async function djangoRefresh(
  refreshToken: string,
): Promise<{ data: RefreshPayload | null; status: number }> {
  return djangoFetch<RefreshPayload>("/api/auth/token/refresh/", {
    method: "POST",
    body: JSON.stringify({ refresh: refreshToken }),
  });
}

export async function djangoLogout(accessToken: string): Promise<void> {
  await djangoFetch("/api/auth/logout/", {
    method: "POST",
    accessToken,
  });
}

/** Authenticated server-side request; refreshes access token on 401 once. */
export async function djangoFetchAuth<T>(
  path: string,
  init?: RequestInit,
): Promise<{ data: T | null; status: number; error?: string }> {
  const { getAuthTokens, setAuthTokens } = await import("@/lib/auth-cookies");
  const { access, refresh } = await getAuthTokens();
  if (!access) {
    return { data: null, status: 401, error: "Not authenticated" };
  }

  let result = await djangoFetch<T>(path, { ...init, accessToken: access });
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
  return result;
}

/** Resolve current user via Django; refreshes access token when expired. */
export async function resolveSessionUser(): Promise<{
  user: User | null;
  newAccess?: string;
}> {
  const { getAuthTokens, setAuthTokens } = await import("@/lib/auth-cookies");
  const { access, refresh } = await getAuthTokens();
  if (!access) return { user: null };

  let me = await djangoMe(access);
  if (me.status === 401 && refresh) {
    const refreshed = await djangoRefresh(refresh);
    if (refreshed.data?.access) {
      await setAuthTokens(refreshed.data.access, refresh);
      me = await djangoMe(refreshed.data.access);
      if (me.data?.user) {
        return { user: me.data.user, newAccess: refreshed.data.access };
      }
    }
    return { user: null };
  }

  if (me.data?.user) {
    return { user: me.data.user };
  }
  return { user: null };
}
