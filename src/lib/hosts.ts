/** Public league site and organizer cabinet hosts. */

export const PUBLIC_SITE_HOSTS = new Set(["otla.space", "www.otla.space"]);
export const ADMIN_SITE_HOST = "admin.otla.space";
export const PUBLIC_SITE_ORIGIN = "https://otla.space";
export const ADMIN_SITE_ORIGIN = "https://admin.otla.space";

export function normalizeHost(raw: string | null | undefined): string {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return "";
  return value.replace(/:\d+$/, "");
}

export function isPublicOtlaHost(raw: string | null | undefined): boolean {
  return PUBLIC_SITE_HOSTS.has(normalizeHost(raw));
}

export function isAdminOtlaHost(raw: string | null | undefined): boolean {
  return normalizeHost(raw) === ADMIN_SITE_HOST;
}

export function isOtlaFamilyHost(raw: string | null | undefined): boolean {
  const host = normalizeHost(raw);
  return host === "otla.space" || host.endsWith(".otla.space");
}

export function organizerCabinetHref(host?: string | null): string {
  if (isPublicOtlaHost(host)) return `${ADMIN_SITE_ORIGIN}/organizer`;
  return "/organizer";
}

export function organizerLoginHref(host: string | null | undefined, next = "/organizer"): string {
  const safeNext = next.startsWith("/") ? next : "/organizer";
  if (isPublicOtlaHost(host)) {
    return `${ADMIN_SITE_ORIGIN}/login?next=${encodeURIComponent(safeNext)}`;
  }
  return `/login?next=${encodeURIComponent(safeNext)}`;
}
