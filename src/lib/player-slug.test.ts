import { describe, expect, it } from "vitest";
import { canonicalPlayerSlug } from "./player-slug";

describe("canonicalPlayerSlug", () => {
  it("maps only the approved Kozhuryakin slug", () => {
    expect(canonicalPlayerSlug("kozhuryakin-andrei-07ff631d")).toBe("kozhuryakin-aleksei-07ff631d");
    expect(canonicalPlayerSlug("kozhuryakin-aleksei-07ff631d")).toBe("kozhuryakin-aleksei-07ff631d");
    expect(canonicalPlayerSlug("olga-bolovinitseva-11d77e3b")).toBe("olga-bolovinitseva-11d77e3b");
  });
});
