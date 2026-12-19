import type { Match, MatchSide, TournamentFormat } from "@/lib/types";

const QUALIFIER_RE = /^([A-Z])([1-9]\d*)$/;
const FINISHED = new Set(["completed", "walkover", "bye", "cancelled"]);

export type PrintSheetSlot = {
  code: string;
  name: string;
  qualifies: boolean;
  wins: number;
  losses: number;
};

export type PrintSheetMatch = {
  id: string;
  title: string;
  side1: string;
  side2: string;
  score: string;
  court: string;
  winner: 1 | 2 | null;
};

export type PrintSheetGroup = {
  letter: string;
  name: string;
  slots: PrintSheetSlot[];
  matches: PrintSheetMatch[];
  finished: boolean;
};

export type PrintSheetRound = {
  index: number;
  label: string;
  matches: PrintSheetMatch[];
};

export type PrintSheet = {
  format: TournamentFormat | string;
  groups: PrintSheetGroup[];
  playoffRounds: PrintSheetRound[];
  thirdPlace?: PrintSheetMatch;
  mainRounds: PrintSheetRound[];
  lowerRounds: PrintSheetRound[];
  grandFinal?: PrintSheetMatch;
  roundRobin?: { slots: PrintSheetSlot[]; matches: PrintSheetMatch[] };
  games: PrintSheetMatch[];
  qualifiersPerGroup: number;
};

export function groupLetterFromKey(key?: string): string {
  if (!key) return "";
  const dash = key.indexOf("-");
  if (dash <= 0) return "";
  const letter = key.slice(0, dash).toUpperCase();
  return /^[A-Z]$/.test(letter) ? letter : "";
}

export function printSideName(side: MatchSide, bye?: boolean): string {
  if (bye) return "Пропуск";
  const names = (side.players ?? [])
    .map((player) => `${player.lastName ?? ""} ${player.firstName ?? ""}`.trim())
    .filter(Boolean);
  if (names.length > 0) return names.join(" / ");
  const label = side.label?.trim();
  if (label) return label;
  return "—";
}

function sideKey(side: MatchSide): string {
  const ids = side.playerIds.filter(Boolean);
  if (ids.length === 0) return "";
  return ids.join(":");
}

function isFinished(match: Match): boolean {
  return FINISHED.has(match.status) || match.status === "walkover";
}

function isPlayable(match: Match): boolean {
  return match.status !== "bye" && !match.isBye && !match.side1Bye && !match.side2Bye;
}

function hasPlayedResults(matches: Match[]): boolean {
  return matches.some((match) => match.status === "completed" || match.status === "walkover");
}

function appearanceRows(matches: Match[]): StandingRow[] {
  const rows: StandingRow[] = [];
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
        wins: 0,
        losses: 0,
        setsFor: 0,
        setsAgainst: 0,
        gamesFor: 0,
        gamesAgainst: 0,
      });
    }
  }
  return rows;
}

function matchTitle(match: Match): string {
  return match.stage || match.round || "Матч";
}

export function toPrintMatch(match: Match): PrintSheetMatch {
  return {
    id: match.id,
    title: matchTitle(match),
    side1: printSideName(match.side1, match.side1Bye),
    side2: printSideName(match.side2, match.side2Bye),
    score: match.score?.trim() || "",
    court: match.court?.trim() || "",
    winner: match.winner,
  };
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

function roundsFrom(matches: Match[], fallback: string): PrintSheetRound[] {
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
      matches: roundMatches.map(toPrintMatch),
    }));
}

type StandingRow = {
  key: string;
  name: string;
  wins: number;
  losses: number;
  setsFor: number;
  setsAgainst: number;
  gamesFor: number;
  gamesAgainst: number;
};

function applySets(match: Match, row1: StandingRow, row2: StandingRow) {
  for (const set of match.scoreSets ?? []) {
    row1.gamesFor += set.side1;
    row1.gamesAgainst += set.side2;
    row2.gamesFor += set.side2;
    row2.gamesAgainst += set.side1;
    if (set.side1 > set.side2) {
      row1.setsFor += 1;
      row2.setsAgainst += 1;
    } else if (set.side2 > set.side1) {
      row2.setsFor += 1;
      row1.setsAgainst += 1;
    }
  }
}

export function rankPrintStandings(matches: Match[]): StandingRow[] {
  const rows = new Map<string, StandingRow>();
  const ensure = (side: MatchSide, bye?: boolean): StandingRow | null => {
    if (bye) return null;
    const key = sideKey(side);
    if (!key) return null;
    const existing = rows.get(key);
    if (existing) return existing;
    const row: StandingRow = {
      key,
      name: printSideName(side),
      wins: 0,
      losses: 0,
      setsFor: 0,
      setsAgainst: 0,
      gamesFor: 0,
      gamesAgainst: 0,
    };
    rows.set(key, row);
    return row;
  };

  for (const match of matches) {
    const row1 = ensure(match.side1, match.side1Bye);
    const row2 = ensure(match.side2, match.side2Bye);
    if (match.status === "bye" || match.isBye) continue;
    if ((match.status === "completed" || match.status === "walkover") && match.winner && row1 && row2) {
      if (match.winner === 1) {
        row1.wins += 1;
        row2.losses += 1;
      } else {
        row2.wins += 1;
        row1.losses += 1;
      }
      applySets(match, row1, row2);
    }
  }

  return [...rows.values()].sort((a, b) => {
    if (a.wins !== b.wins) return b.wins - a.wins;
    if (a.losses !== b.losses) return a.losses - b.losses;
    const setDiffA = a.setsFor - a.setsAgainst;
    const setDiffB = b.setsFor - b.setsAgainst;
    if (setDiffA !== setDiffB) return setDiffB - setDiffA;
    const gameDiffA = a.gamesFor - a.gamesAgainst;
    const gameDiffB = b.gamesFor - b.gamesAgainst;
    if (gameDiffA !== gameDiffB) return gameDiffB - gameDiffA;
    return a.name.localeCompare(b.name, "ru");
  });
}

function collectQualifierCodes(matches: Match[]): string[] {
  const codes = new Set<string>();
  for (const match of matches) {
    const stage = match.bracketStage || match.round;
    if (stage !== "main" && stage !== "playoff") continue;
    if ((match.roundIndex ?? 0) !== 0) continue;
    for (const side of [match.side1, match.side2]) {
      const label = side.label?.trim() ?? "";
      if (QUALIFIER_RE.test(label)) codes.add(label);
    }
  }
  return [...codes].sort((a, b) => a.localeCompare(b, "en"));
}

function inferQualifiersPerGroup(groups: string[], codes: string[], playoffSlots: number): number {
  if (groups.length === 0) return 0;
  const perLetter = groups.map((letter) => codes.filter((code) => code.startsWith(letter)).length);
  const known = perLetter.filter((count) => count > 0);
  if (known.length === groups.length) return Math.max(...known);
  if (playoffSlots > 0 && playoffSlots % groups.length === 0) return playoffSlots / groups.length;
  return 2;
}

function resolvePlayoffName(
  side: MatchSide,
  bye: boolean | undefined,
  fillers: Map<string, string>,
): string {
  if (bye) return "Пропуск";
  const named = printSideName(side, bye);
  const label = side.label?.trim() ?? "";
  if (QUALIFIER_RE.test(label)) {
    const filler = fillers.get(label);
    return filler ? `${label} · ${filler}` : label;
  }
  if (QUALIFIER_RE.test(named)) {
    const filler = fillers.get(named);
    return filler ? `${named} · ${filler}` : named;
  }
  return named;
}

function toResolvedMatch(match: Match, fillers: Map<string, string>): PrintSheetMatch {
  const printed = toPrintMatch(match);
  return {
    ...printed,
    side1: resolvePlayoffName(match.side1, match.side1Bye, fillers),
    side2: resolvePlayoffName(match.side2, match.side2Bye, fillers),
  };
}

export function buildPrintSheet(format: TournamentFormat | string, matches: Match[]): PrintSheet {
  const groupMatches = matches.filter((match) => (match.bracketStage || match.round) === "group");
  const letters = [...new Set(groupMatches.map((match) => groupLetterFromKey(match.bracketKey)).filter(Boolean))].sort();
  const playoffSource = matches.filter((match) => {
    const stage = match.bracketStage || match.round;
    return stage === "main" || stage === "playoff";
  });
  const firstRoundSlots = playoffSource.filter((match) => (match.roundIndex ?? 0) === 0).length * 2;
  const codes = collectQualifierCodes(playoffSource);
  const qualifiersPerGroup = inferQualifiersPerGroup(letters, codes, firstRoundSlots);

  const fillers = new Map<string, string>();
  const groups: PrintSheetGroup[] = letters.map((letter) => {
    const inGroup = sortMatches(groupMatches.filter((match) => groupLetterFromKey(match.bracketKey) === letter));
    const ranked = hasPlayedResults(inGroup) ? rankPrintStandings(inGroup) : appearanceRows(inGroup);
    const finished = inGroup.length > 0 && inGroup.every(isFinished);
    const slots = ranked.map((row, index) => {
      const code = `${letter}${index + 1}`;
      if (index < qualifiersPerGroup) fillers.set(code, row.name);
      return {
        code,
        name: row.name,
        qualifies: index < qualifiersPerGroup,
        wins: row.wins,
        losses: row.losses,
      };
    });
    return {
      letter,
      name: `Группа ${letter}`,
      slots,
      matches: inGroup.filter(isPlayable).map(toPrintMatch),
      finished,
    };
  });

  // If playoff already has real names, still keep group codes from standings.
  for (const match of playoffSource) {
    if ((match.roundIndex ?? 0) !== 0) continue;
    for (const side of [match.side1, match.side2]) {
      const label = side.label?.trim() ?? "";
      if (!QUALIFIER_RE.test(label) || fillers.has(label)) continue;
      const named = printSideName(side);
      if (named && named !== label && named !== "—") fillers.set(label, named);
    }
  }

  const playoffRounds = roundsFrom(playoffSource, "Плей-офф").map((round, roundIndex) => ({
    ...round,
    matches: sortMatches(playoffSource.filter((match) => (match.roundIndex ?? 0) === round.index)).map((match) =>
      roundIndex === 0 ? toResolvedMatch(match, fillers) : toPrintMatch(match),
    ),
  }));

  const third = matches.find((match) => (match.bracketStage || match.round) === "third_place");
  const lower = matches.filter((match) => (match.bracketStage || match.round) === "lower");
  const grand = matches.find((match) => (match.bracketStage || match.round) === "grand_final");
  const main = matches.filter((match) => (match.bracketStage || match.round) === "main");

  const isRoundRobin = format === "round_robin";
  const roundRobin = isRoundRobin
    ? {
        slots: rankPrintStandings(matches).map((row, index) => ({
          code: String(index + 1),
          name: row.name,
          qualifies: index < 1,
          wins: row.wins,
          losses: row.losses,
        })),
        matches: sortMatches(matches).map(toPrintMatch),
      }
    : undefined;

  const games = [...matches.filter(isPlayable)]
    .sort((a, b) => {
      const aGroup = (a.bracketStage || a.round) === "group" ? 0 : 1;
      const bGroup = (b.bracketStage || b.round) === "group" ? 0 : 1;
      if (aGroup !== bGroup) return aGroup - bGroup;
      if (aGroup === 0) {
        const letter = groupLetterFromKey(a.bracketKey).localeCompare(groupLetterFromKey(b.bracketKey), "en");
        if (letter !== 0) return letter;
      }
      const round = (a.roundIndex ?? 0) - (b.roundIndex ?? 0);
      if (round !== 0) return round;
      const pos = (a.position ?? 0) - (b.position ?? 0);
      if (pos !== 0) return pos;
      return (a.bracketKey || a.id).localeCompare(b.bracketKey || b.id, "en");
    })
    .map((match) => toResolvedMatch(match, fillers));

  return {
    format,
    groups,
    playoffRounds: format === "groups_playoff" ? playoffRounds : [],
    thirdPlace: third ? toPrintMatch(third) : undefined,
    mainRounds: format === "groups_playoff" || format === "round_robin" ? [] : roundsFrom(main, "Сетка"),
    lowerRounds: roundsFrom(lower, "Нижняя сетка"),
    grandFinal: grand ? toPrintMatch(grand) : undefined,
    roundRobin,
    games,
    qualifiersPerGroup,
  };
}
