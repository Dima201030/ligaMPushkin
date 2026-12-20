import type { Match, MatchSide } from "@/lib/types";
import {
  buildPrintSheet,
  groupLetterFromKey,
  printSideName,
  type PrintSheetRound,
} from "@/lib/print-sheet";

const PLAYABLE_STATUSES = new Set<string>(["scheduled", "live", "completed", "walkover", "disqualified"]);
const SCORED_STATUSES = new Set<string>(["completed", "walkover", "disqualified"]);

export type LiveGridCell = {
  matchId: string | null;
  text: string;
  result: "win" | "loss" | "self" | "empty" | "pending";
  playable: boolean;
};

export type LiveGridSlot = {
  key: string;
  code: string;
  name: string;
  tableName: string;
  qualifies: boolean;
  wins: number;
  losses: number;
  points: number;
  place: number | null;
  cells: LiveGridCell[];
};

export type LiveGridGroup = {
  letter: string;
  name: string;
  slots: LiveGridSlot[];
  matches: Match[];
  finished: boolean;
};

export type LivePlayoffRound = {
  index: number;
  label: string;
  matches: Match[];
};

export type LiveGrid = {
  groups: LiveGridGroup[];
  playoffRounds: LivePlayoffRound[];
  thirdPlace: Match | null;
  mainRounds: LivePlayoffRound[];
  lowerRounds: LivePlayoffRound[];
  grandFinal: Match | null;
  roundRobin: LiveGridGroup | null;
  qualifiersPerGroup: number;
  pendingCount: number;
  scoredCount: number;
};

export function sideKey(side: MatchSide): string {
  const ids = side.playerIds.filter(Boolean);
  if (ids.length === 0) return "";
  return ids.join(":");
}

export function matchStage(match: Match): string {
  return match.bracketStage || match.round || "";
}

export function isByeMatch(match: Match): boolean {
  return Boolean(match.isBye || match.status === "bye" || match.side1Bye || match.side2Bye);
}

export function hasRecordedResults(matches: Match[]): boolean {
  return matches.some((match) => SCORED_STATUSES.has(match.status));
}

export function canEnterScore(match: Match): boolean {
  if (isByeMatch(match) || match.status === "cancelled") return false;
  if (!PLAYABLE_STATUSES.has(match.status)) return false;
  return match.side1.playerIds.length > 0 && match.side2.playerIds.length > 0;
}

export function isScored(match: Match): boolean {
  return SCORED_STATUSES.has(match.status);
}

function meetingBetween(matches: Match[], keyA: string, keyB: string): Match | undefined {
  return matches.find((match) => {
    if (isByeMatch(match)) return false;
    const a = sideKey(match.side1);
    const b = sideKey(match.side2);
    return (a === keyA && b === keyB) || (a === keyB && b === keyA);
  });
}

function cellScore(match: Match, rowIsSide1: boolean): string {
  if (match.scoreSets && match.scoreSets.length > 0) {
    return match.scoreSets
      .map((set) => (rowIsSide1 ? `${set.side1}:${set.side2}` : `${set.side2}:${set.side1}`))
      .join(" ");
  }
  const raw = match.score?.trim() || "";
  if (raw) {
    if (rowIsSide1) return raw;
    return raw.replace(/(\d+)\s*:\s*(\d+)/g, "$2:$1");
  }
  if (match.status === "walkover" && match.winner) {
    const rowWon = (rowIsSide1 && match.winner === 1) || (!rowIsSide1 && match.winner === 2);
    return rowWon ? "W" : "L";
  }
  if ((match.status as string) === "disqualified") return "DQ";
  return "";
}

function groupCells(
  rowKey: string,
  keys: string[],
  matches: Match[],
  tournamentStatus?: string,
): LiveGridCell[] {
  return keys.map((otherKey) => {
    if (otherKey === rowKey) {
      return { matchId: null, text: "", result: "self", playable: false };
    }
    const meeting = meetingBetween(matches, rowKey, otherKey);
    if (!meeting) {
      return { matchId: null, text: "", result: "empty", playable: false };
    }
    const playable = canEnterScore(meeting);
    if (!isScored(meeting) || !meeting.winner) {
      return {
        matchId: meeting.id,
        text: meeting.status === "live" && tournamentStatus !== "completed" ? "идёт" : "",
        result: "pending",
        playable,
      };
    }
    const rowIsSide1 = sideKey(meeting.side1) === rowKey;
    const rowWon = (rowIsSide1 && meeting.winner === 1) || (!rowIsSide1 && meeting.winner === 2);
    return {
      matchId: meeting.id,
      text: cellScore(meeting, rowIsSide1),
      result: rowWon ? "win" : "loss",
      playable,
    };
  });
}

function appearanceKeys(matches: Match[]): { key: string; name: string; tableName: string }[] {
  const rows: { key: string; name: string; tableName: string }[] = [];
  const seen = new Set<string>();
  for (const match of matches) {
    for (const [side, bye] of [
      [match.side1, match.side1Bye],
      [match.side2, match.side2Bye],
    ] as const) {
      if (bye) continue;
      const key = sideKey(side);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      rows.push({
        key,
        name: printSideName(side),
        tableName: printSideName(side),
      });
    }
  }
  return rows;
}

function sortMatches(matches: Match[]): Match[] {
  return [...matches].sort((a, b) => {
    const round = (a.roundIndex ?? 0) - (b.roundIndex ?? 0);
    if (round !== 0) return round;
    const pos = (a.position ?? 0) - (b.position ?? 0);
    if (pos !== 0) return pos;
    return (a.bracketKey || a.id).localeCompare(b.bracketKey || b.id, "en");
  });
}

function roundsFrom(matches: Match[], fallback: string): LivePlayoffRound[] {
  const byRound = new Map<number, Match[]>();
  for (const match of sortMatches(matches)) {
    const index = match.roundIndex ?? 0;
    if (!byRound.has(index)) byRound.set(index, []);
    byRound.get(index)!.push(match);
  }
  return [...byRound.entries()]
    .sort(([a], [b]) => a - b)
    .map(([index, roundMatches]) => ({
      index,
      label: roundMatches[0]?.stage || fallback,
      matches: roundMatches,
    }));
}

function slotsFor(
  matches: Match[],
  codesPrefix: string,
  qualifiers: number,
  rankedNames: Map<string, { name: string; tableName: string; wins: number; losses: number; points: number; place: number | null; qualifies: boolean; code: string }>,
  tournamentStatus?: string,
): LiveGridSlot[] {
  const appearance = appearanceKeys(matches);
  const keysFromRank = [...rankedNames.keys()];
  const keys = keysFromRank.length > 0 ? keysFromRank : appearance.map((row) => row.key);
  return keys.map((key, index) => {
    const ranked = rankedNames.get(key);
    const fallback = appearance.find((row) => row.key === key);
    return {
      key,
      code: ranked?.code ?? `${codesPrefix}${index + 1}`,
      name: ranked?.name ?? fallback?.name ?? "—",
      tableName: ranked?.tableName ?? fallback?.tableName ?? "—",
      qualifies: ranked?.qualifies ?? index < qualifiers,
      wins: ranked?.wins ?? 0,
      losses: ranked?.losses ?? 0,
      points: ranked?.points ?? 0,
      place: ranked?.place ?? null,
      cells: groupCells(key, keys, matches, tournamentStatus),
    };
  });
}

export function liveSideName(match: Match, side: 1 | 2): string {
  const current = side === 1 ? match.side1 : match.side2;
  const bye = side === 1 ? match.side1Bye : match.side2Bye;
  return printSideName(current, bye);
}

export function buildLiveGrid(format: string, matches: Match[], tournamentStatus?: string): LiveGrid {
  const sheet = buildPrintSheet(format, matches);
  const groupMatches = matches.filter((match) => matchStage(match) === "group");
  const letters = [...new Set(groupMatches.map((match) => groupLetterFromKey(match.bracketKey)).filter(Boolean))].sort();

  const groups: LiveGridGroup[] = letters.map((letter) => {
    const inGroup = sortMatches(groupMatches.filter((match) => groupLetterFromKey(match.bracketKey) === letter));
    const printed = sheet.groups.find((group) => group.letter === letter);
    const ranked = new Map(
      (printed?.slots ?? []).map((slot, index) => {
        const appearance = appearanceKeys(inGroup);
        const key = appearance[index]?.key ?? "";
        // Prefer standings order from print sheet; map names back to player keys.
        const byName = appearance.find((row) => row.name === slot.name);
        return [
          byName?.key || key,
          {
            name: slot.name,
            tableName: slot.tableName,
            wins: slot.wins,
            losses: slot.losses,
            points: slot.points,
            place: slot.place,
            qualifies: slot.qualifies,
            code: slot.code,
          },
        ] as const;
      }),
    );
    return {
      letter,
      name: `Группа ${letter}`,
      slots: slotsFor(inGroup, letter, sheet.qualifiersPerGroup, ranked, tournamentStatus),
      matches: inGroup.filter((match) => !isByeMatch(match)),
      finished: Boolean(printed?.finished),
    };
  });

  const playoffSource = matches.filter((match) => {
    const stage = matchStage(match);
    return stage === "main" || stage === "playoff";
  });
  const playoffRounds =
    format === "groups_playoff" ? roundsFrom(playoffSource, "Плей-офф") : [];
  const mainRounds =
    format === "groups_playoff" ? [] : roundsFrom(matches.filter((match) => matchStage(match) === "main"), "Раунд");
  const lowerRounds = roundsFrom(
    matches.filter((match) => matchStage(match) === "lower"),
    "Нижняя сетка",
  );

  let roundRobin: LiveGridGroup | null = null;
  if (format === "round_robin") {
    const ranked = new Map(
      (sheet.roundRobin?.slots ?? []).map((slot) => {
        const appearance = appearanceKeys(matches);
        const byName = appearance.find((row) => row.name === slot.name);
        return [
          byName?.key || "",
          {
            name: slot.name,
            tableName: slot.tableName,
            wins: slot.wins,
            losses: slot.losses,
            points: slot.points,
            place: slot.place,
            qualifies: slot.qualifies,
            code: slot.code,
          },
        ] as const;
      }),
    );
    roundRobin = {
      letter: "",
      name: "Круговая таблица",
      slots: slotsFor(matches, "", 1, ranked, tournamentStatus),
      matches: sortMatches(matches.filter((match) => !isByeMatch(match))),
      finished: matches.filter((match) => !isByeMatch(match)).every(isScored),
    };
  }

  const playable = matches.filter((match) => !isByeMatch(match) && match.status !== "cancelled");
  return {
    groups,
    playoffRounds: playoffRounds.length ? playoffRounds : format === "olympic" || format === "double_elimination" ? mainRounds : playoffRounds,
    thirdPlace: matches.find((match) => matchStage(match) === "third_place") ?? null,
    mainRounds,
    lowerRounds,
    grandFinal: matches.find((match) => matchStage(match) === "grand_final") ?? null,
    roundRobin,
    qualifiersPerGroup: sheet.qualifiersPerGroup,
    pendingCount: playable.filter((match) => !isScored(match)).length,
    scoredCount: playable.filter(isScored).length,
  };
}

export function playoffRoundsFor(grid: LiveGrid, format: string): LivePlayoffRound[] {
  if (format === "groups_playoff") return grid.playoffRounds;
  if (format === "round_robin") return [];
  return grid.mainRounds.length ? grid.mainRounds : grid.playoffRounds;
}

export type { PrintSheetRound };
