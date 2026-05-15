/** Server-side Django API base (BFF). Falls back to public env for local dev. */
export function getBackendBaseUrl(): string | null {
  const raw =
    process.env.DJANGO_API_URL?.trim() ||
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    "";
  if (!raw) return null;
  return raw.replace(/\/$/, "");
}

export function isBackendConfigured(): boolean {
  return getBackendBaseUrl() !== null;
}
