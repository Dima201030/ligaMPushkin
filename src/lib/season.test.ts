import { describe, expect, it } from "vitest";
import { currentSeasonYear, msUntilNextSeasonYear } from "./season";

describe("currentSeasonYear", () => {
  it("uses the Moscow calendar year", () => {
    expect(currentSeasonYear(new Date("2026-12-31T20:30:00Z"))).toBe(2026);
    expect(currentSeasonYear(new Date("2026-12-31T21:30:00Z"))).toBe(2027);
    expect(currentSeasonYear(new Date("2027-01-02T00:00:00Z"))).toBe(2027);
  });

  it("counts down to the next Moscow New Year", () => {
    const now = new Date("2026-12-31T20:59:59Z");
    expect(msUntilNextSeasonYear(now)).toBe(1000);
  });
});
