import type { Match, MatchSide, TournamentFormat } from "@/lib/types";

const QUALIFIER_RE = /^([A-Z])([1-9]\d*)$/;
const FINISHED = new Set(["completed", "walkover", "bye", "cancelled"]);

export type PrintSheetSlot = {
  code: string;
  name: string;
  tableName: string;
  qualifies: boolean;
  wins: number;
  losses: number;
  points: number;
  place: number | null;
  cells: PrintSheetCell[];
};

export type PrintSheetCell = {
  text: string;
  result: "win" | "loss" | "self" | "empty";
};

export type PrintSheetMatch = {
  id: string;
  title: string;
  side1: string;
  side2: string;
  score: string;
  court: string;
  winner: 1 | 2 | null;
  number?: number;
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

export function printTableName(side: MatchSide, bye?: boolean): string {
  if (bye) return "Пропуск";
  const names = (side.players ?? [])
    .map((player) => {
      const last = (player.lastName ?? "").trim();
      const initial = (player.firstName ?? "").trim().slice(0, 1);
      if (!last && !initial) return "";
      return initial ? `${last} ${initial}.` : last;
    })
    .filter(Boolean);
  if (names.length > 0) return names.join(" / ");
  return printSideName(side, bye);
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
        tableName: printTableName(side),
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
  tableName: string;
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
      tableName: printTableName(side),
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

const FEEDER_RE = /^Победитель\s+(.+)$/i;
const BRACKET_CODE_RE = /(?:^|[\s-])R\d+\s*M\d+$/i;

function compactBracketKey(key: string): string {
  return key.replace(/\s+/g, "").toUpperCase();
}

function flipScore(score: string): string {
  return score.replace(/(\d+)\s*:\s*(\d+)/g, "$2:$1");
}

function scoreFromSide(match: Match, side: 1 | 2): string {
  if (match.scoreSets && match.scoreSets.length > 0) {
    return match.scoreSets
      .map((set) => (side === 1 ? `${set.side1}:${set.side2}` : `${set.side2}:${set.side1}`))
      .join(" ");
  }
  const raw = match.score?.trim() || "";
  if (!raw) {
    if (match.status === "walkover" && match.winner) return match.winner === side ? "W" : "L";
    return "";
  }
  return side === 1 ? raw : flipScore(raw);
}

function meetingBetween(matches: Match[], keyA: string, keyB: string): Match | undefined {
  return matches.find((match) => {
    if (!isPlayable(match)) return false;
    const a = sideKey(match.side1);
    const b = sideKey(match.side2);
    return (a === keyA && b === keyB) || (a === keyB && b === keyA);
  });
}

function groupCells(rowKey: string, keys: string[], matches: Match[]): PrintSheetCell[] {
  return keys.map((otherKey) => {
    if (otherKey === rowKey) return { text: "", result: "self" };
    const meeting = meetingBetween(matches, rowKey, otherKey);
    if (!meeting || (meeting.status !== "completed" && meeting.status !== "walkover") || !meeting.winner) {
      return { text: "", result: "empty" };
    }
    const rowIsSide1 = sideKey(meeting.side1) === rowKey;
    const rowWon = (rowIsSide1 && meeting.winner === 1) || (!rowIsSide1 && meeting.winner === 2);
    return {
      text: scoreFromSide(meeting, rowIsSide1 ? 1 : 2),
      result: rowWon ? "win" : "loss",
    };
  });
}

function humanizeFeeder(
  name: string,
  numbers: Map<string, number>,
  byKey: Map<string, Match>,
  fillers: Map<string, string>,
): string {
  const feeder = name.trim().match(FEEDER_RE);
  const rawKey = feeder ? feeder[1].trim() : name.trim();
  const source = byKey.get(rawKey) ?? byKey.get(compactBracketKey(rawKey));
  const advanced = advancedByeName(source, fillers);
  if (advanced && advanced !== "Пропуск" && advanced !== "—") return advanced;
  if (!feeder) {
    if (BRACKET_CODE_RE.test(name.trim())) return "Победитель предыдущего матча";
    return name;
  }
  const number = numbers.get(rawKey) ?? numbers.get(compactBracketKey(rawKey));
  if (number) return `Победитель матча ${number}`;
  if (BRACKET_CODE_RE.test(rawKey) || /R\d+\s*M\d+/i.test(rawKey)) return "Победитель предыдущего матча";
  return name;
}

function toResolvedMatch(
  match: Match,
  fillers: Map<string, string>,
  numbers: Map<string, number>,
  byKey: Map<string, Match>,
): PrintSheetMatch {
  const printed = toPrintMatch(match);
  const number = match.bracketKey ? numbers.get(match.bracketKey) ?? numbers.get(compactBracketKey(match.bracketKey)) : undefined;
  return {
    ...printed,
    title: number ? `${printed.title} · матч ${number}` : printed.title,
    side1: humanizeFeeder(resolvePlayoffName(match.side1, match.side1Bye, fillers), numbers, byKey, fillers),
    side2: humanizeFeeder(resolvePlayoffName(match.side2, match.side2Bye, fillers), numbers, byKey, fillers),
    number,
  };
}

function numberPlayoffMatches(matches: Match[]): Map<string, number> {
  const numbers = new Map<string, number>();
  sortMatches(matches.filter((match) => match.status !== "cancelled")).forEach((match, index) => {
    const number = index + 1;
    if (!match.bracketKey) return;
    numbers.set(match.bracketKey, number);
    numbers.set(compactBracketKey(match.bracketKey), number);
  });
  return numbers;
}

function indexMatchesByKey(matches: Match[]): Map<string, Match> {
  const byKey = new Map<string, Match>();
  for (const match of matches) {
    if (!match.bracketKey) continue;
    byKey.set(match.bracketKey, match);
    byKey.set(compactBracketKey(match.bracketKey), match);
  }
  return byKey;
}

function advancedByeName(match: Match | undefined, fillers: Map<string, string>): string | null {
  if (!match || !(match.isBye || match.status === "bye" || match.side1Bye || match.side2Bye)) return null;
  if (match.side1Bye && !match.side2Bye) return resolvePlayoffName(match.side2, match.side2Bye, fillers);
  if (match.side2Bye && !match.side1Bye) return resolvePlayoffName(match.side1, match.side1Bye, fillers);
  if (match.winner === 1) return resolvePlayoffName(match.side1, match.side1Bye, fillers);
  if (match.winner === 2) return resolvePlayoffName(match.side2, match.side2Bye, fillers);
  return null;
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
    const keys = ranked.map((row) => row.key);
    const slots = ranked.map((row, index) => {
      const code = `${letter}${index + 1}`;
      if (index < qualifiersPerGroup) fillers.set(code, row.name);
      return {
        code,
        name: row.name,
        tableName: row.tableName || row.name,
        qualifies: index < qualifiersPerGroup,
        wins: row.wins,
        losses: row.losses,
        points: row.wins * 2 + row.losses,
        place: finished || hasPlayedResults(inGroup) ? index + 1 : null,
        cells: groupCells(row.key, keys, inGroup),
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

  const numbered = new Map<string, Match>();
  for (const match of [
    ...playoffSource,
    ...matches.filter((match) => {
      const stage = match.bracketStage || match.round;
      return stage === "third_place" || stage === "lower" || stage === "grand_final" || stage === "main";
    }),
  ]) {
    numbered.set(match.id, match);
  }
  const playoffNumbers = numberPlayoffMatches([...numbered.values()]);
  const playoffByKey = indexMatchesByKey([...numbered.values()]);

  const playoffRounds = roundsFrom(playoffSource, "Плей-офф").map((round) => ({
    ...round,
    matches: sortMatches(playoffSource.filter((match) => (match.roundIndex ?? 0) === round.index)).map((match) =>
      toResolvedMatch(match, fillers, playoffNumbers, playoffByKey),
    ),
  }));

  const third = matches.find((match) => (match.bracketStage || match.round) === "third_place");
  const lower = matches.filter((match) => (match.bracketStage || match.round) === "lower");
  const grand = matches.find((match) => (match.bracketStage || match.round) === "grand_final");
  const main = matches.filter((match) => (match.bracketStage || match.round) === "main");

  const isRoundRobin = format === "round_robin";
  const roundRobin = isRoundRobin
    ? {
        slots: rankPrintStandings(matches).map((row, index, ranked) => ({
          code: String(index + 1),
          name: row.name,
          tableName: row.tableName || row.name,
          qualifies: index < 1,
          wins: row.wins,
          losses: row.losses,
          points: row.wins * 2 + row.losses,
          place: hasPlayedResults(matches) ? index + 1 : null,
          cells: groupCells(
            row.key,
            ranked.map((item) => item.key),
            matches,
          ),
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
    .map((match) => toResolvedMatch(match, fillers, playoffNumbers, playoffByKey));

  return {
    format,
    groups,
    playoffRounds: format === "groups_playoff" ? playoffRounds : [],
    thirdPlace: third ? toResolvedMatch(third, fillers, playoffNumbers, playoffByKey) : undefined,
    mainRounds:
      format === "groups_playoff" || format === "round_robin"
        ? []
        : roundsFrom(main, "Сетка").map((round) => ({
            ...round,
            matches: sortMatches(main.filter((match) => (match.roundIndex ?? 0) === round.index)).map((match) =>
              toResolvedMatch(match, fillers, playoffNumbers, playoffByKey),
            ),
          })),
    lowerRounds: roundsFrom(lower, "Нижняя сетка").map((round) => ({
      ...round,
      matches: sortMatches(lower.filter((match) => (match.roundIndex ?? 0) === round.index)).map((match) =>
        toResolvedMatch(match, fillers, playoffNumbers, playoffByKey),
      ),
    })),
    grandFinal: grand ? toResolvedMatch(grand, fillers, playoffNumbers, playoffByKey) : undefined,
    roundRobin,
    games,
    qualifiersPerGroup,
  };
}
