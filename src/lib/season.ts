const SEASON_TZ = "Europe/Moscow";

/** Current playing year in the league timezone. */
export function currentSeasonYear(now = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone: SEASON_TZ, year: "numeric" }).format(now),
  );
}

/** Milliseconds until the next Moscow New Year, at least one second. */
export function msUntilNextSeasonYear(now = new Date()): number {
  const year = currentSeasonYear(now);
  const next = Date.parse(`${year + 1}-01-01T00:00:00+03:00`);
  return Math.max(1000, next - now.getTime());
}
