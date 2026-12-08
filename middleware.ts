import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps the Django access token fresh.
 *
 * Server Components cannot write cookies, so an expired access token used to
 * surface as a crash (or a silent logout) an hour after signing in. Here —
 * before any page or route handler runs — we swap an expired/missing access
 * token for a new one using the refresh token, and forward the new cookie to
 * the rest of the request.
 */

const ACCESS_MAX_AGE = 60 * 60;
const REFRESH_SKEW_SECONDS = 60;

function backendBase(): string | null {
  const raw =
    process.env.DJANGO_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "";
  if (!raw) return null;
  return raw.replace(/\/+$/, "").replace(/\/api$/, "");
}

/** Seconds-since-epoch expiry of a JWT, or null when it cannot be read. */
function jwtExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp : null;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const base = backendBase();
  if (!base) return NextResponse.next(); // demo mode: nothing to refresh

  const access = request.cookies.get("access_token")?.value;
  const refresh = request.cookies.get("refresh_token")?.value;
  if (!refresh) return NextResponse.next();

  const now = Math.floor(Date.now() / 1000);
  const expiry = access ? jwtExpiry(access) : null;
  if (expiry !== null && expiry - now > REFRESH_SKEW_SECONDS) {
    return NextResponse.next();
  }

  let newAccess: string | null = null;
  let refreshRejected = false;
  try {
    const res = await fetch(`${base}/api/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
      cache: "no-store",
    });
    if (res.ok) {
      newAccess = ((await res.json()) as { access?: string }).access ?? null;
    } else if (res.status === 401 || res.status === 400) {
      refreshRejected = true;
    }
  } catch {
    // API unreachable: leave cookies alone and let the page show its own error.
    return NextResponse.next();
  }

  if (newAccess) {
    request.cookies.set("access_token", newAccess);
    const response = NextResponse.next({ request: { headers: request.headers } });
    response.cookies.set("access_token", newAccess, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
      maxAge: ACCESS_MAX_AGE,
    });
    return response;
  }

  if (refreshRejected) {
    // Refresh token expired or revoked: sign the visitor out cleanly.
    request.cookies.delete("access_token");
    request.cookies.delete("refresh_token");
    const response = NextResponse.next({ request: { headers: request.headers } });
    response.cookies.delete("access_token");
    response.cookies.delete("refresh_token");
    return response;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
