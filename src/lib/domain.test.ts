import { describe, expect, it } from "vitest";
import { CATEGORIES, CATEGORY_BY_SLUG } from "./domain";

describe("category colors", () => {
  it("uses a distinct accent for every category", () => {
    const colors = CATEGORIES.map((category) => category.color.toLowerCase());
    expect(new Set(colors).size).toBe(CATEGORIES.length);
  });

  it("keeps the agreed extremes: Masters red, Newcomers lime", () => {
    expect(CATEGORY_BY_SLUG.masters.color).toBe("#b02a1f");
    expect(CATEGORY_BY_SLUG.newcomers.color).toBe("#b7d334");
    expect(CATEGORY_BY_SLUG.newcomers.textColor).toBe("#5f700c");
  });
});
