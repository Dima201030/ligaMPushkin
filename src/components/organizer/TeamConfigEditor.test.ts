import { describe, expect, it } from "vitest";
import { MAX_RUBBERS_PER_TIE, defaultTeamConfig, minPlayersToField } from "./TeamConfigEditor";

describe("team config rubber counts", () => {
  it("defaults to a short organizer template, not nine rubbers", () => {
    const config = defaultTeamConfig();
    expect(config.rubbers.length).toBe(3);
    expect(config.rubbers.length).toBeLessThan(9);
  });

  it("computes lineup size for one rubber", () => {
    const config = defaultTeamConfig();
    config.rubbers = [{ kind: "singles", label: "Одиночка" }];
    config.playerCanPlayMultiple = false;
    config.maxRubbersPerPlayer = 1;
    expect(minPlayersToField(config)).toBe(1);
  });

  it("computes lineup size for ten-plus mixed rubbers", () => {
    const config = defaultTeamConfig();
    config.rubbers = Array.from({ length: 10 }, (_, index) => ({
      kind: index % 3 === 2 ? ("doubles" as const) : ("singles" as const),
      label: `Матч ${index + 1}`,
    }));
    config.playerCanPlayMultiple = true;
    config.maxRubbersPerPlayer = 3;
    expect(config.rubbers.length).toBe(10);
    expect(minPlayersToField(config)).toBeGreaterThanOrEqual(2);
  });

  it("exposes a safety ceiling above nine", () => {
    expect(MAX_RUBBERS_PER_TIE).toBeGreaterThan(9);
  });

  it("keeps a roster range so teams may differ in size", () => {
    const config = defaultTeamConfig();
    expect(config.rosterMin).toBeLessThan(config.rosterMax);
    expect(minPlayersToField(config)).toBeLessThanOrEqual(config.rosterMin);
  });
});
