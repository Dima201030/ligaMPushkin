import { describe, expect, it } from "vitest";
import { canSeePublicLineup } from "./publicLineupVisibility";

describe("canSeePublicLineup", () => {
  it("shows lineup when API did not hide it (open mode / both published)", () => {
    expect(canSeePublicLineup({ lineupHidden: false })).toBe(true);
    expect(canSeePublicLineup({})).toBe(true);
  });

  it("hides lineup when API sets lineupHidden (blind, not both published)", () => {
    expect(canSeePublicLineup({ lineupHidden: true })).toBe(false);
  });
});
