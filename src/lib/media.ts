// In production the app is mounted under a secret base path, so public assets
// and Go API files at /api/files/{id} must be requested through that prefix.
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

const COVER_PLACEHOLDER_PATH = "/images/cover-placeholder.svg";

/** Neutral cover; always includes NEXT_PUBLIC_BASE_PATH when set. */
export const COVER_PLACEHOLDER = `${BASE_PATH}${COVER_PLACEHOLDER_PATH}`;

/**
 * Resolve a cover URL for the browser/SSR.
 * - missing → neutral placeholder
 * - `/images/…` and `/api/…` get the current base path
 * - absolute/external URLs pass through
 */
export function resolveCoverUrl(url?: string | null): string {
  if (!url) return COVER_PLACEHOLDER;
  if (
    url === COVER_PLACEHOLDER_PATH ||
    url.startsWith("/images/cover-placeholder")
  ) {
    return COVER_PLACEHOLDER;
  }
  if (url.startsWith("/images/") || url.startsWith("/api/")) {
    if (BASE_PATH && url.startsWith(`${BASE_PATH}/`)) return url;
    return `${BASE_PATH}${url}`;
  }
  return url;
}

/**
 * A photo the organizer uploaded through the API.
 * Stock paths under /images and the Pairly placeholder are not user media.
 */
export function userMediaSrc(url?: string | null): string | undefined {
  if (!url) return undefined;
  const raw = url.trim();
  if (!raw || raw.includes("cover-placeholder")) return undefined;

  let path = raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      path = new URL(raw).pathname;
    } catch {
      return undefined;
    }
  }

  if (BASE_PATH && path.startsWith(`${BASE_PATH}/`)) {
    path = path.slice(BASE_PATH.length);
  }
  if (!path.startsWith("/api/files/")) return undefined;

  const id = path.slice("/api/files/".length);
  if (!id || id.includes("/") || id.includes("..") || id.includes("?")) return undefined;
  return resolveCoverUrl(`/api/files/${id}`);
}
