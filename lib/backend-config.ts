/**
 * Server-side Django API origin (BFF). Falls back to the public env for local dev.
 *
 * Accepts `http://host:8000`, `http://host:8000/` and `http://host:8000/api`
 * — callers always append paths that start with `/api/`.
 */
export function getBackendBaseUrl(): string | null {
  const raw =
    process.env.DJANGO_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "";
  if (!raw) return null;
  return raw.replace(/\/+$/, "").replace(/\/api$/, "");
}

export function isBackendConfigured(): boolean {
  return getBackendBaseUrl() !== null;
}
