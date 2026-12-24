import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  CATEGORY_BY_SLUG,
  collectedEntryFees,
  entryFeeForUnit,
  entryFeeUnitLabel,
  publicCategories,
  publicCategoryName,
  tournamentCollectedFees,
  tournamentsCollectedFeesForYear,
  unnumberedPublicCategories,
} from "./domain";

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

  it("shows the approved public numbers and hides unused beginners and newcomers", () => {
    expect(publicCategoryName("masters")).toBe("2 категория");
    expect(publicCategoryName("challenger")).toBe("3 категория");
    expect(publicCategoryName("futures")).toBe("4 категория");
    expect(publicCategoryName("rookies")).toBe("5 категория");
    expect(CATEGORY_BY_SLUG.masters.name).toBe("Masters");
    expect(publicCategories().map((category) => category.slug)).toEqual([
      "masters",
      "challenger",
      "futures",
      "rookies",
    ]);
    expect(publicCategories(["beginners"]).map((category) => category.slug)).toContain("beginners");
    expect(publicCategoryName("beginners")).toBe("beginners");
    expect(unnumberedPublicCategories(["masters", "beginners"])).toEqual(["beginners"]);
  });
});

describe("entry fee is per person", () => {
  it("charges a pair for two players in doubles and mixed", () => {
    expect(entryFeeForUnit(6000, "doubles")).toBe(12000);
    expect(entryFeeForUnit(6000, "mixed")).toBe(12000);
    expect(collectedEntryFees(9, 6000, "doubles")).toBe(108000);
  });

  it("keeps singles and team fees without a pair multiplier", () => {
    expect(entryFeeForUnit(6000, "singles")).toBe(6000);
    expect(collectedEntryFees(23, 6000, "singles")).toBe(138000);
    expect(entryFeeUnitLabel("teams")).toBe("за команду");
    expect(entryFeeUnitLabel("doubles")).toBe("с человека");
  });

  it("uses confirmed participants when present and confirmed_count otherwise", () => {
    expect(
      tournamentCollectedFees({
        entryFee: 6000,
        type: "doubles",
        participants: [{ status: "confirmed" }, { status: "confirmed" }, { status: "pending" }],
      }),
    ).toBe(24000);
    expect(
      tournamentCollectedFees({ entryFee: 6000, type: "singles", confirmedCount: 4 }),
    ).toBe(24000);
  });
});

describe("annual collected fees", () => {
  it("sums only tournaments of the requested year", () => {
    expect(
      tournamentsCollectedFeesForYear(
        [
          { startsAt: "2026-02-10T09:00:00Z", entryFee: 3000, type: "singles", confirmedCount: 10 },
          { startsAt: "2026-05-01T09:00:00Z", entryFee: 5000, type: "doubles", confirmedCount: 4 },
          { startsAt: "2025-12-20T09:00:00Z", entryFee: 6000, type: "singles", confirmedCount: 20 },
        ],
        2026,
      ),
    ).toBe(3000 * 10 + 5000 * 2 * 4);
  });
});
