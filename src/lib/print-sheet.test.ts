import { describe, expect, it } from "vitest";
import type { Match, MatchSide } from "@/lib/types";
import { buildPrintSheet, printSideName } from "./print-sheet";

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

describe("print-sheet", () => {
  it("prints full names instead of ids", () => {
    expect(printSideName(side("p1", "Иванов", "Иван"))).toBe("Иванов Иван");
  });

  it("builds groups with real names and qualifier codes from the saved draw", () => {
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
      match({
        id: "g2",
        bracketStage: "group",
        bracketKey: "B-GBR1M1",
        side1: side("b1", "Сидоров", "Сидор"),
        side2: side("b2", "Козлов", "Козьма"),
        status: "completed",
        winner: 1,
        score: "6:4",
        scoreSets: [{ side1: 6, side2: 4 }],
      }),
      match({
        id: "sf",
        stage: "Полуфинал",
        round: "main",
        bracketStage: "main",
        roundIndex: 0,
        position: 0,
        side1: placeholder("A1"),
        side2: placeholder("B1"),
      }),
    ];

    const sheet = buildPrintSheet("groups_playoff", matches);
    expect(sheet.groups).toHaveLength(2);
    expect(sheet.groups[0]?.slots[0]?.name).toBe("Иванов Иван");
    expect(sheet.groups[0]?.slots[0]?.qualifies).toBe(true);
    expect(sheet.playoffRounds[0]?.matches[0]?.side1).toBe("A1 · Иванов Иван");
    expect(sheet.playoffRounds[0]?.matches[0]?.side2).toBe("B1 · Сидоров Сидор");
  });

  it("fills playoff slots with current group names before the group is finished", () => {
    const sheet = buildPrintSheet("groups_playoff", [
      match({
        id: "g1",
        bracketStage: "group",
        bracketKey: "A-GAR1M1",
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
      }),
      match({
        id: "g2",
        bracketStage: "group",
        bracketKey: "B-GBR1M1",
        side1: side("b1", "Сидоров", "Сидор"),
        side2: side("b2", "Козлов", "Козьма"),
      }),
      match({
        id: "sf",
        stage: "Полуфинал",
        round: "main",
        bracketStage: "main",
        roundIndex: 0,
        position: 0,
        side1: placeholder("A1"),
        side2: placeholder("B1"),
      }),
    ]);
    expect(sheet.playoffRounds[0]?.matches[0]?.side1).toBe("A1 · Иванов Иван");
    expect(sheet.playoffRounds[0]?.matches[0]?.side2).toBe("B1 · Сидоров Сидор");
    expect(sheet.games.find((game) => game.id === "sf")?.side1).toBe("A1 · Иванов Иван");
    expect(sheet.games).toHaveLength(3);
  });

  it("keeps roster order and zero records until a real group match is played", () => {
    const sheet = buildPrintSheet("groups_playoff", [
      match({
        id: "bye",
        bracketStage: "group",
        bracketKey: "A-GAR1M1",
        side1: side("a1", "Иванов", "Иван"),
        side2: placeholder("Пропуск"),
        side2Bye: true,
        status: "bye",
        winner: 1,
        isBye: true,
      }),
      match({
        id: "g1",
        bracketStage: "group",
        bracketKey: "A-GAR1M2",
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
      }),
    ]);
    expect(sheet.groups[0]?.slots.map((slot) => slot.name)).toEqual(["Иванов Иван", "Петров Пётр"]);
    expect(sheet.groups[0]?.slots[0]?.wins).toBe(0);
    expect(sheet.groups[0]?.matches).toHaveLength(1);
    expect(sheet.games).toHaveLength(1);
  });

  it("keeps more than two groups and does not invent a two-group scheme", () => {
    const matches: Match[] = ["A", "B", "C"].flatMap((letter, index) => [
      match({
        id: `g${letter}`,
        bracketStage: "group",
        bracketKey: `${letter}-G${letter}R1M1`,
        side1: side(`${letter}1`, `Игрок${letter}1`, "Имя"),
        side2: side(`${letter}2`, `Игрок${letter}2`, "Имя"),
      }),
      match({
        id: `p${letter}`,
        stage: "1/4 финала",
        bracketStage: "main",
        roundIndex: 0,
        position: index,
        side1: placeholder(`${letter}1`),
        side2: placeholder(`${letter}2`),
      }),
    ]);

    const sheet = buildPrintSheet("groups_playoff", matches);
    expect(sheet.groups.map((group) => group.letter)).toEqual(["A", "B", "C"]);
    expect(sheet.qualifiersPerGroup).toBe(2);
    expect(sheet.playoffRounds[0]?.matches).toHaveLength(3);
  });

  it("fills a round-robin cross table from each participant view", () => {
    const sheet = buildPrintSheet("groups_playoff", [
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
      match({
        id: "g2",
        bracketStage: "group",
        bracketKey: "A-GAR1M2",
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a3", "Сидоров", "Сидор"),
        status: "completed",
        winner: 1,
        score: "6:4",
        scoreSets: [{ side1: 6, side2: 4 }],
      }),
      match({
        id: "g3",
        bracketStage: "group",
        bracketKey: "A-GAR1M3",
        side1: side("a2", "Петров", "Пётр"),
        side2: side("a3", "Сидоров", "Сидор"),
      }),
    ]);

    const slots = sheet.groups[0]?.slots ?? [];
    const ivanov = slots.find((slot) => slot.name === "Иванов Иван");
    const petrov = slots.find((slot) => slot.name === "Петров Пётр");
    const petrovIndex = slots.findIndex((slot) => slot.name === "Петров Пётр");
    const sidorovIndex = slots.findIndex((slot) => slot.name === "Сидоров Сидор");
    expect(ivanov?.cells[0]?.result).toBe("self");
    expect(ivanov?.cells[petrovIndex]).toEqual({ text: "6:3", result: "win" });
    expect(petrov?.cells[slots.findIndex((slot) => slot.name === "Иванов Иван")]).toEqual({ text: "3:6", result: "loss" });
    expect(ivanov?.points).toBe(4);
    expect(petrov?.cells[sidorovIndex]?.result).toBe("empty");
  });

  it("prints playoff feeders as match numbers instead of bracket codes", () => {
    const sheet = buildPrintSheet("single_elimination", [
      match({
        id: "qf",
        stage: "1/4 финала",
        round: "main",
        bracketStage: "main",
        bracketKey: "R1M1",
        roundIndex: 0,
        position: 0,
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
        status: "completed",
        winner: 1,
        score: "6:2",
      }),
      match({
        id: "sf",
        stage: "Полуфинал",
        round: "main",
        bracketStage: "main",
        bracketKey: "R2M1",
        roundIndex: 1,
        position: 0,
        side1: placeholder("Победитель R1M1"),
        side2: placeholder("Победитель R1M2"),
      }),
    ]);

    expect(sheet.mainRounds[0]?.matches[0]?.number).toBe(1);
    expect(sheet.mainRounds[1]?.matches[0]?.side1).toBe("Победитель матча 1");
    expect(sheet.mainRounds[1]?.matches[0]?.side2).toBe("Победитель предыдущего матча");
    expect(sheet.mainRounds[1]?.matches[0]?.side1).not.toMatch(/R\d+M\d+/);
    expect(sheet.games.find((game) => game.id === "sf")?.side1).toBe("Победитель матча 1");
    expect(JSON.stringify(sheet)).not.toMatch(/R1M/);
  });

  it("prints the player who advanced through a bye instead of a bare group code", () => {
    const sheet = buildPrintSheet("groups_playoff", [
      match({
        id: "g1",
        bracketStage: "group",
        bracketKey: "A-GAR1M1",
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
      }),
      match({
        id: "bye",
        stage: "1/8 финала",
        round: "main",
        bracketStage: "main",
        bracketKey: "R1M1",
        roundIndex: 0,
        position: 0,
        side1: placeholder("A1"),
        side2: placeholder("Пропуск"),
        side2Bye: true,
        status: "bye",
        winner: 1,
        isBye: true,
      }),
      match({
        id: "qf",
        stage: "1/4 финала",
        round: "main",
        bracketStage: "main",
        bracketKey: "R2M1",
        roundIndex: 1,
        position: 0,
        side1: placeholder("Победитель R1M1"),
        side2: placeholder("B1"),
      }),
    ]);
    expect(sheet.playoffRounds[1]?.matches[0]?.side1).toBe("A1 · Иванов Иван");
  });
});
