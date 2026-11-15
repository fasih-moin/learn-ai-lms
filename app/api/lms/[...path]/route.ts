import { NextResponse } from "next/server";
import { lmsFetch } from "@/lib/lms";

/**
 * Backend-for-frontend proxy: `/api/lms/<path>` → Django `/api/<path>/` with
 * the visitor's httpOnly session attached (or the demo backend when no API
 * is configured). Keeps tokens out of browser JavaScript.
 *
 * Session-changing auth endpoints are excluded — they set cookies and live
 * under `/api/auth/*`. Profile and password endpoints pass through.
 */
type Context = { params: Promise<{ path: string[] }> };

const SEGMENT = /^[A-Za-z0-9_-]+$/;
const BLOCKED = new Set(["auth/login", "auth/register", "auth/logout", "auth/token"]);

async function handle(req: Request, { params }: Context) {
  const { path } = await params;
  if (path.length === 0 ||
    BLOCKED.has(path.slice(0, 2).join("/")) ||
    !path.every((s) => SEGMENT.test(s))) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  let body: unknown;
  if (req.method !== "GET" && req.method !== "DELETE") {
    const text = await req.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
      }
    } else {
      body = {};
    }
  }

  const search = new URL(req.url).search;
  const result = await lmsFetch<unknown>(
    `/api/${path.join("/")}/${search}`,
    { method: req.method, body },
    { requireAuth: false },
  );

  if (result.status === 204) return new NextResponse(null, { status: 204 });
  if (result.error || result.status >= 400) {
    return NextResponse.json(
      { error: result.error ?? "Request failed." },
      { status: result.status >= 400 ? result.status : 502 },
    );
  }
  return NextResponse.json(result.data, { status: result.status });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
