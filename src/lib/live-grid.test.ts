import { describe, expect, it } from "vitest";
import type { Match, MatchSide } from "@/lib/types";
import { buildLiveGrid, canEnterScore } from "./live-grid";

function side(id: string, lastName: string, firstName: string, label?: string): MatchSide {
  return {
    playerIds: [id],
    players: [{ id, lastName, firstName }],
    label,
  };
}

function placeholder(label: string): MatchSide {
  return { playerIds: [], label };
}

function match(partial: Partial<Match> & Pick<Match, "id">): Match {
  return {
    tournamentId: "t1",
    tournamentTitle: "Тест",
    type: "singles",
    stage: "Группа A",
    round: "group",
    scheduledAt: "2026-12-19T10:00:00.000Z",
    status: "scheduled",
    side1: placeholder("—"),
    side2: placeholder("—"),
    winner: null,
    isDoubles: false,
    ...partial,
  };
}

describe("live-grid", () => {
  it("puts a clickable pending cell on the group cross table", () => {
    const matches: Match[] = [
      match({
        id: "g1",
        bracketStage: "group",
        bracketKey: "A-GAR1M1",
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
      }),
      match({
        id: "sf",
        stage: "Полуфинал",
        round: "main",
        bracketStage: "main",
        roundIndex: 0,
        side1: placeholder("A1"),
        side2: placeholder("B1"),
      }),
    ];
    const grid = buildLiveGrid("groups_playoff", matches);
    expect(grid.groups).toHaveLength(1);
    const cell = grid.groups[0]?.slots[0]?.cells.find((item) => item.matchId === "g1");
    expect(cell?.playable).toBe(true);
    expect(cell?.result).toBe("pending");
    expect(canEnterScore(matches[0]!)).toBe(true);
    expect(grid.playoffRounds[0]?.matches[0]?.id).toBe("sf");
  });

  it("fills the cross-table score from the row player view", () => {
    const matches: Match[] = [
      match({
        id: "g1",
        bracketStage: "group",
        bracketKey: "A-GAR1M1",
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
        status: "completed",
        winner: 1,
        score: "6:3",
        scoreSets: [{ side1: 6, side2: 3 }],
      }),
    ];
    const grid = buildLiveGrid("groups_playoff", matches);
    const ivanov = grid.groups[0]?.slots.find((slot) => slot.name === "Иванов Иван");
    const petrov = grid.groups[0]?.slots.find((slot) => slot.name === "Петров Пётр");
    const ivanovCell = ivanov?.cells.find((cell) => cell.matchId === "g1");
    const petrovCell = petrov?.cells.find((cell) => cell.matchId === "g1");
    expect(ivanovCell).toMatchObject({ text: "6:3", result: "win" });
    expect(petrovCell).toMatchObject({ text: "3:6", result: "loss" });
  });
});
