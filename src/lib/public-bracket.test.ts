import { describe, expect, it } from "vitest";
import type { Match, MatchSide } from "@/lib/types";
import { buildPublicBracket, isPublicMatchListItem, mergeMatchSnapshots } from "./public-bracket";

function side(id: string, lastName: string, firstName: string, slug?: string): MatchSide {
  return {
    playerIds: [id],
    players: [{ id, lastName, firstName, slug }],
  };
}

function placeholder(label?: string): MatchSide {
  return { playerIds: [], label };
}

function match(partial: Partial<Match> & Pick<Match, "id">): Match {
  return {
    tournamentId: "t1",
    tournamentTitle: "Тест",
    type: "singles",
    stage: "Группа A",
    round: "group",
    scheduledAt: "",
    status: "scheduled",
    side1: placeholder(),
    side2: placeholder(),
    winner: null,
    isDoubles: false,
    ...partial,
  };
}

describe("public-bracket", () => {
  it("keeps groups and playoff from the saved draw", () => {
    const view = buildPublicBracket("groups_playoff", [
      match({
        id: "g1",
        bracketStage: "group",
        bracketKey: "A-GAR1M1",
        roundIndex: 0,
        side1: side("a1", "Иванов", "Иван", "ivanov"),
        side2: side("a2", "Петров", "Пётр", "petrov"),
        status: "completed",
        winner: 1,
        score: "6:3",
      }),
      match({
        id: "p1",
        stage: "Финал",
        round: "playoff",
        bracketStage: "playoff",
        bracketKey: "R1M1",
        roundIndex: 0,
        position: 0,
        side1: side("a1", "Иванов", "Иван", "ivanov"),
        side2: placeholder("B1"),
      }),
    ]);

    expect(view.groups).toHaveLength(1);
    expect(view.groups[0]?.letter).toBe("A");
    expect(view.groups[0]?.players.map((player) => player.name)).toEqual(["Иван Иванов", "Пётр Петров"]);
    expect(view.groups[0]?.matches[0]?.score).toBe("6:3");
    expect(view.playoffRounds[0]?.matches[0]?.side1.name).toBe("Иван Иванов");
    expect(view.playoffRounds[0]?.matches[0]?.side2.name).toBe("Ждёт победителя");
    expect(view.playoffRounds[0]?.matches[0]?.side2.name).not.toContain("B1");
  });

  it("fills a finished match and leaves an unfinished slot empty", () => {
    const view = buildPublicBracket("olympic", [
      match({
        id: "sf",
        stage: "Полуфинал",
        round: "main",
        bracketStage: "main",
        roundIndex: 0,
        position: 0,
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
        status: "completed",
        winner: 2,
        score: "4:6",
      }),
      match({
        id: "f",
        stage: "Финал",
        round: "main",
        bracketStage: "main",
        roundIndex: 1,
        position: 0,
        side1: placeholder("Победитель полуфинала"),
        side2: placeholder(),
      }),
    ]);

    const semi = view.mainRounds[0]?.matches[0];
    expect(semi?.side2.winner).toBe(true);
    expect(semi?.score).toBe("4:6");
    const final = view.mainRounds[1]?.matches[0];
    expect(final?.side1.name).toBe("Победитель полуфинала");
    expect(final?.side2.name).toBe("Ждёт победителя");
    expect(final?.side2.waiting).toBe(true);
    expect(final?.score).toBe("");
  });

  it("does not invent a player name from a qualifier code", () => {
    const view = buildPublicBracket("groups_playoff", [
      match({
        id: "g1",
        bracketStage: "group",
        bracketKey: "A-GAR1M1",
        side1: side("a1", "Иванов", "Иван"),
        side2: side("a2", "Петров", "Пётр"),
        status: "completed",
        winner: 1,
        score: "6:1",
      }),
      match({
        id: "p1",
        stage: "1/4 финала",
        bracketStage: "playoff",
        roundIndex: 0,
        side1: placeholder("A1"),
        side2: placeholder("Победитель R1M6"),
      }),
    ]);

    const slot = view.playoffRounds[0]?.matches[0];
    expect(slot?.side1.name).toBe("Ждёт победителя");
    expect(slot?.side2.name).toBe("Ждёт победителя");
    expect(slot?.side1.name).not.toContain("Иванов");
    expect(slot?.side1.name).not.toMatch(/A1|R1M6/);
  });

  it("keeps a bye and a real label that is already a player name", () => {
    const view = buildPublicBracket("groups_playoff", [
      match({
        id: "p1",
        bracketStage: "playoff",
        roundIndex: 0,
        side1: { playerIds: [], label: "Кожемякин Дмитрий" },
        side2: placeholder("Пропуск"),
        side2Bye: true,
      }),
    ]);

    const slot = view.playoffRounds[0]?.matches[0];
    expect(slot?.side1.name).toBe("Кожемякин Дмитрий");
    expect(slot?.side2.name).toBe("Пропуск");
  });

  it("omits unresolved group matches and keeps real group games", () => {
    const view = buildPublicBracket("groups_playoff", [
      match({
        id: "real",
        bracketStage: "group",
        bracketKey: "A-GAR1M2",
        side1: side("a1", "Чернов", "Валентин"),
        side2: side("a2", "Миронов", "Виктор"),
        status: "completed",
        winner: 1,
        score: "7:5, 6:1",
      }),
      match({
        id: "phantom",
        bracketStage: "group",
        bracketKey: "A-GAR2M1",
        side1: placeholder(),
        side2: side("a2", "Миронов", "Виктор"),
        status: "scheduled",
      }),
      match({
        id: "upcoming",
        bracketStage: "group",
        bracketKey: "B-GBR1M2",
        side1: side("b1", "Махлина", "Наталья"),
        side2: side("b2", "Сергеева", "Ксения"),
        status: "scheduled",
      }),
    ]);

    expect(view.groups.find((group) => group.letter === "A")?.matches.map((item) => item.id)).toEqual(["real"]);
    expect(view.groups.find((group) => group.letter === "A")?.matches[0]?.score).toBe("7:5, 6:1");
    expect(view.groups.find((group) => group.letter === "B")?.matches.map((item) => item.id)).toEqual(["upcoming"]);
  });

  it("hides one-sided group rows from the public match list and keeps real games", () => {
    const real = match({
      id: "real",
      bracketStage: "group",
      bracketKey: "A-GAR1M2",
      side1: side("a1", "Чернов", "Валентин"),
      side2: side("a2", "Миронов", "Виктор"),
      status: "completed",
      winner: 1,
      score: "7:5, 6:1",
    });
    const phantom = match({
      id: "phantom",
      bracketStage: "group",
      bracketKey: "A-GAR2M1",
      side1: placeholder(),
      side2: side("a2", "Миронов", "Виктор"),
      status: "scheduled",
    });
    const upcoming = match({
      id: "upcoming",
      bracketStage: "group",
      bracketKey: "B-GBR1M2",
      side1: side("b1", "Махлина", "Наталья"),
      side2: side("b2", "Сергеева", "Ксения"),
      status: "scheduled",
    });
    const playoff = match({
      id: "playoff",
      stage: "1/16 финала",
      round: "playoff",
      bracketStage: "playoff",
      side1: side("p1", "Швайковский", "Александр"),
      side2: placeholder("B1"),
      status: "scheduled",
    });
    const bye = match({
      id: "bye",
      bracketStage: "group",
      bracketKey: "A-GAR1M1",
      status: "bye",
      isBye: true,
    });

    expect(isPublicMatchListItem(real)).toBe(true);
    expect(isPublicMatchListItem(upcoming)).toBe(true);
    expect(isPublicMatchListItem(phantom)).toBe(false);
    expect(isPublicMatchListItem(playoff)).toBe(true);
    expect(isPublicMatchListItem(bye)).toBe(false);
  });

  it("merges live results into the published draw without dropping empty slots", () => {
    const published = [
      match({ id: "bye", bracketStage: "group", bracketKey: "A-GAR1M1", status: "bye", isBye: true }),
      match({
        id: "p1",
        bracketStage: "playoff",
        roundIndex: 0,
        side1: placeholder("A1"),
        side2: placeholder(),
      }),
    ];
    const live = [
      match({
        id: "p1",
        bracketStage: "playoff",
        roundIndex: 0,
        side1: side("a1", "Иванов", "Иван"),
        side2: side("b1", "Сидоров", "Сидор"),
        status: "completed",
        winner: 1,
        score: "6:2",
      }),
    ];

    const merged = mergeMatchSnapshots(published, live);
    expect(merged).toHaveLength(2);
    expect(merged.find((item) => item.id === "bye")?.status).toBe("bye");
    expect(merged.find((item) => item.id === "p1")?.score).toBe("6:2");
  });
});
