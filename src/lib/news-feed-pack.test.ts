import { describe, expect, it } from "vitest";
import { packNewsFeedColumns } from "./news-feed-pack";

describe("packNewsFeedColumns", () => {
  it("places each card in the shorter column with a fixed gap", () => {
    const placed = packNewsFeedColumns([141, 540, 823, 141, 823, 823, 141], 20);
    expect(placed.map((item) => item.column)).toEqual([0, 1, 0, 1, 1, 0, 1]);
    expect(placed[0]).toEqual({ column: 0, top: 0 });
    expect(placed[1]).toEqual({ column: 1, top: 0 });
    expect(placed[2]).toEqual({ column: 0, top: 161 });
    expect(placed[3]).toEqual({ column: 1, top: 560 });
    expect(placed[4].top - (placed[3].top + 141)).toBe(20);
    expect(placed[5].top - (placed[2].top + 823)).toBe(20);
  });

  it("keeps a single card at the top of the first column", () => {
    expect(packNewsFeedColumns([180], 20)).toEqual([{ column: 0, top: 0 }]);
  });
});
