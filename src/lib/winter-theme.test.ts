import { describe, expect, it } from "vitest";
import {
  isWinterThemeActive,
  moscowCalendarDate,
  resolveWinterNow,
} from "./winter-theme";

describe("winter theme cutoff", () => {
  it("uses the Moscow calendar date, not UTC", () => {
    expect(moscowCalendarDate(new Date("2027-02-24T20:59:59.000Z"))).toBe("2027-02-24");
    expect(moscowCalendarDate(new Date("2027-02-24T21:00:00.000Z"))).toBe("2027-02-25");
  });

  it("stays on through the end of 24 February 2027 Moscow", () => {
    expect(isWinterThemeActive(new Date("2027-01-01T00:00:00+03:00"))).toBe(true);
    expect(isWinterThemeActive(new Date("2027-02-24T23:59:59+03:00"))).toBe(true);
  });

  it("turns off at 00:00 on 25 February 2027 Moscow", () => {
    expect(isWinterThemeActive(new Date("2027-02-24T21:00:00.000Z"))).toBe(false);
    expect(isWinterThemeActive(new Date("2027-02-25T00:00:00+03:00"))).toBe(false);
    expect(isWinterThemeActive(new Date("2027-02-25T12:00:00+03:00"))).toBe(false);
  });

  it("does not flip early when the server clock is still 24 February UTC", () => {
    expect(isWinterThemeActive(new Date("2027-02-24T21:30:00.000Z"))).toBe(false);
  });

  it("reads a date-only override as a Moscow calendar day", () => {
    expect(isWinterThemeActive(resolveWinterNow("2027-02-24"))).toBe(true);
    expect(isWinterThemeActive(resolveWinterNow("2027-02-25"))).toBe(false);
  });
});
