import { describe, expect, it } from "vitest";
import {
  clubHomeRedirectPath,
  clubPath,
  isPlatformClubName,
  isPlatformClubSlug,
  keepsClubQuery,
  normalizeClubSlug,
  parseClubCookie,
  resolveClubSlug,
  stripClubPrefix,
  tournamentPath,
} from "./tenant";

describe("normalizeClubSlug", () => {
  it("accepts valid slugs and trims/cases them", () => {
    expect(normalizeClubSlug(" Mr-Pushkin ")).toBe("mr-pushkin");
    expect(normalizeClubSlug("demo-club-5275")).toBe("demo-club-5275");
  });

  it("rejects empty, unsafe and malformed slugs", () => {
    expect(normalizeClubSlug(null)).toBeNull();
    expect(normalizeClubSlug("")).toBeNull();
    expect(normalizeClubSlug("  ")).toBeNull();
    expect(normalizeClubSlug("bad slug")).toBeNull();
    expect(normalizeClubSlug("../etc/passwd")).toBeNull();
    expect(normalizeClubSlug("клуб")).toBeNull();
  });
});

describe("resolveClubSlug", () => {
  it("returns the first valid candidate", () => {
    expect(resolveClubSlug(null, "bad slug", "second-club", "third-club")).toBe("second-club");
  });

  it("falls back to the default tenant", () => {
    expect(resolveClubSlug(null, undefined, "")).toBe("mr-pushkin");
  });
});

describe("stripClubPrefix", () => {
  it("keeps plain paths unchanged", () => {
    expect(stripClubPrefix("/tournaments")).toEqual({ clubSlug: null, restPath: "/tournaments" });
    expect(stripClubPrefix("/")).toEqual({ clubSlug: null, restPath: "/" });
  });

  it("extracts an old club prefix and keeps the rest", () => {
    expect(stripClubPrefix("/c/mr-pushkin")).toEqual({ clubSlug: "mr-pushkin", restPath: "/" });
    expect(stripClubPrefix("/c/mr-pushkin/rating")).toEqual({
      clubSlug: "mr-pushkin",
      restPath: "/rating",
    });
  });

  it("ignores malformed prefixes", () => {
    expect(stripClubPrefix("/c/Bad Slug/rating")).toEqual({
      clubSlug: null,
      restPath: "/c/Bad Slug/rating",
    });
  });
});

describe("parseClubCookie", () => {
  it("reads pairly_club from a cookie header", () => {
    expect(parseClubCookie("a=1; pairly_club=mr-pushkin; b=2")).toBe("mr-pushkin");
  });

  it("normalizes and validates values", () => {
    expect(parseClubCookie("pairly_club=MR-PUSHKIN")).toBe("mr-pushkin");
    expect(parseClubCookie("pairly_club=bad slug")).toBeNull();
    expect(parseClubCookie("other=1")).toBeNull();
    expect(parseClubCookie(null)).toBeNull();
  });
});

describe("keepsClubQuery", () => {
  it("keeps club query for organizer pages and API tenant selection", () => {
    expect(keepsClubQuery("/organizer/members")).toBe(true);
    expect(keepsClubQuery("/organizer/settings")).toBe(true);
    expect(keepsClubQuery("/organizer/clubs")).toBe(true);
    expect(keepsClubQuery("/api/tournaments/demo/matches/events")).toBe(true);
  });

  it("does not keep club query on public pages", () => {
    expect(keepsClubQuery("/")).toBe(false);
    expect(keepsClubQuery("/rating")).toBe(false);
    expect(keepsClubQuery("/players")).toBe(false);
    expect(keepsClubQuery("/tournaments")).toBe(false);
  });
});

describe("clubPath", () => {
  it("builds a club path from the current page", () => {
    expect(clubPath("mr-pushkin")).toBe("/c/mr-pushkin");
    expect(clubPath("mr-pushkin", "/rating")).toBe("/c/mr-pushkin/rating");
    expect(clubPath("mr-pushkin", "/c/old/rating")).toBe("/c/mr-pushkin/rating");
  });

  it("falls back to the default slug", () => {
    expect(clubPath("bad slug")).toBe("/c/mr-pushkin");
  });
});

describe("isPlatformClubSlug / isPlatformClubName", () => {
  it("treats pairly as a reserved platform brand, not a club", () => {
    expect(isPlatformClubSlug("pairly")).toBe(true);
    expect(isPlatformClubSlug("Pairly")).toBe(true);
    expect(isPlatformClubSlug("otla")).toBe(true);
    expect(isPlatformClubSlug("OTLA")).toBe(true);
    expect(isPlatformClubSlug("mr-pushkin")).toBe(false);
    expect(isPlatformClubName("Pairly")).toBe(true);
    expect(isPlatformClubName("OTLA")).toBe(true);
    expect(isPlatformClubName("Mr. Pushkin")).toBe(false);
  });
});

describe("clubHomeRedirectPath", () => {
  it("sends a bare club prefix to the public club page", () => {
    expect(clubHomeRedirectPath("/c/mr-pushkin")).toBe("/clubs/mr-pushkin");
    expect(clubHomeRedirectPath("/c/mr-pushkin/")).toBe("/clubs/mr-pushkin");
  });

  it("leaves tournament routes and other club prefixes alone", () => {
    expect(clubHomeRedirectPath("/c/mr-pushkin/tournaments/winter-cup")).toBeNull();
    expect(clubHomeRedirectPath("/c/mr-pushkin/rating")).toBeNull();
    expect(clubHomeRedirectPath("/clubs/mr-pushkin")).toBeNull();
  });
});

describe("tournamentPath", () => {
  it("builds a club-scoped tournament URL without acting as a switcher", () => {
    expect(tournamentPath("mr-pushkin", "winter-cup")).toBe(
      "/c/mr-pushkin/tournaments/winter-cup",
    );
  });

  it("falls back to the legacy path when club is unknown or reserved", () => {
    expect(tournamentPath(null, "winter-cup")).toBe("/tournaments/winter-cup");
    expect(tournamentPath("pairly", "winter-cup")).toBe("/tournaments/winter-cup");
  });
});
