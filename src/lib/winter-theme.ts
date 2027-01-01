/** Public winter accent: on through 24 Feb 2027, off from 00:00 25 Feb 2027 Europe/Moscow. */

export const WINTER_THEME_OFF_DATE = "2027-02-25";

const MOSCOW_TZ = "Europe/Moscow";
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function moscowCalendarDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: MOSCOW_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isWinterThemeActive(now: Date = new Date()): boolean {
  return moscowCalendarDate(now) < WINTER_THEME_OFF_DATE;
}

/** Date-only values are Moscow midnights. Invalid values fall back to the real clock. */
export function resolveWinterNow(raw: string | undefined = process.env.OTLA_WINTER_NOW): Date {
  const value = raw?.trim();
  if (!value) return new Date();
  const parsed = DATE_ONLY.test(value) ? new Date(`${value}T00:00:00+03:00`) : new Date(value);
  if (Number.isNaN(parsed.getTime())) return new Date();
  return parsed;
}
