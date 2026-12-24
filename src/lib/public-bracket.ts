import { groupLetterFromKey } from "@/lib/print-sheet";
import { publicPlayerName } from "@/lib/utils";
import type { Match, MatchSide, MatchStatus, TournamentFormat } from "@/lib/types";

export type PublicBracketSide = {
  name: string;
  slug?: string;
  winner: boolean;
  empty: boolean;
  waiting: boolean;
};

const WAITING_SLOT = "Ждёт победителя";
const QUALIFIER_RE = /^[A-Z][1-9]\d*$/;
const FEEDER_CODE_RE = /(?:^|[\s-])R\d+\s*M\d+$/i;

function isWaitingLabel(label: string) {
  if (!label || label === "—" || label.toUpperCase() === "TBD") return true;
  if (QUALIFIER_RE.test(label)) return true;
  if (FEEDER_CODE_RE.test(label)) return true;
  return false;
}

export type PublicBracketMatch = {
  id: string;
  side1: PublicBracketSide;
  side2: PublicBracketSide;
  score: string;
  status: MatchStatus;
  live: boolean;
};

export type PublicBracketPlayer = {
  key: string;
  name: string;
  slug?: string;
  wins: number;
  losses: number;
};

export type PublicBracketGroup = {
  letter: string;
  name: string;
  players: PublicBracketPlayer[];
  matches: PublicBracketMatch[];
};

export type PublicBracketRound = {
  index: number;
  label: string;
  matches: PublicBracketMatch[];
};

export type PublicBracketView = {
  format: string;
  groups: PublicBracketGroup[];
  playoffRounds: PublicBracketRound[];
  mainRounds: PublicBracketRound[];
  lowerRounds: PublicBracketRound[];
  thirdPlace?: PublicBracketMatch;
  grandFinal?: PublicBracketMatch;
  roundRobinPlayers: PublicBracketPlayer[];
  roundRobinMatches: PublicBracketMatch[];
};

function stageOf(match: Match) {
  return match.bracketStage || match.round;
}

function sortMatches(matches: Match[]) {
  return [...matches].sort((a, b) => {
    const round = (a.roundIndex ?? 0) - (b.roundIndex ?? 0);
    if (round !== 0) return round;
    const pos = (a.position ?? 0) - (b.position ?? 0);
    if (pos !== 0) return pos;
    return (a.bracketKey || a.id).localeCompare(b.bracketKey || b.id, "en");
  });
}

function playerName(player: NonNullable<MatchSide["players"]>[number]) {
  return publicPlayerName(player);
}

function sideKey(side: MatchSide) {
  return side.playerIds.filter(Boolean).join(":");
}

export function publicSideView(side: MatchSide, bye: boolean | undefined, winner: boolean): PublicBracketSide {
  const label = side.label?.trim() ?? "";
  if (bye || label === "Пропуск") {
    return { name: "Пропуск", winner, empty: false, waiting: false };
  }
  const named = (side.players ?? [])
    .map((player) => ({ name: playerName(player), slug: player.slug?.trim() || undefined }))
    .filter((player) => player.name);
  if (named.length > 0) {
    return {
      name: named.map((player) => player.name).join(" / "),
      slug: named.length === 1 ? named[0]?.slug : undefined,
      winner,
      empty: false,
      waiting: false,
    };
  }
  if (label && !isWaitingLabel(label)) {
    return { name: label, winner, empty: false, waiting: false };
  }
  return { name: WAITING_SLOT, winner: false, empty: true, waiting: true };
}

export function toPublicMatch(match: Match): PublicBracketMatch {
  const done = match.status === "completed" || match.status === "walkover";
  return {
    id: match.id,
    side1: publicSideView(match.side1, match.side1Bye, done && match.winner === 1),
    side2: publicSideView(match.side2, match.side2Bye, done && match.winner === 2),
    score: match.score?.trim() || "",
    status: match.status,
    live: match.status === "live",
  };
}

function isCountable(match: Match) {
  return match.status !== "bye" && !match.isBye && !match.side1Bye && !match.side2Bye;
}

function sideIsResolved(side: MatchSide, bye?: boolean) {
  if (bye) return false;
  const view = publicSideView(side, false, false);
  return !view.empty && !view.waiting && view.name !== "Пропуск";
}

function isPublicGroupMatch(match: Match) {
  return isCountable(match) && sideIsResolved(match.side1, match.side1Bye) && sideIsResolved(match.side2, match.side2Bye);
}

export function isPublicMatchListItem(match: Match) {
  if (match.status === "bye" || match.isBye) return false;
  if (stageOf(match) === "group") return isPublicGroupMatch(match);
  return true;
}

function standingFrom(matches: Match[]): PublicBracketPlayer[] {
  const rows = new Map<string, PublicBracketPlayer>();
  const order: string[] = [];

  const ensure = (side: MatchSide, bye?: boolean) => {
    if (bye) return;
    const key = sideKey(side);
    if (!key || rows.has(key)) return;
    const view = publicSideView(side, false, false);
    if (view.empty) return;
    rows.set(key, { key, name: view.name, slug: view.slug, wins: 0, losses: 0 });
    order.push(key);
  };

  for (const match of matches) {
    ensure(match.side1, match.side1Bye);
    ensure(match.side2, match.side2Bye);
    if (!isCountable(match)) continue;
    if (match.status !== "completed" && match.status !== "walkover") continue;
    if (match.winner !== 1 && match.winner !== 2) continue;
    const winner = match.winner === 1 ? match.side1 : match.side2;
    const loser = match.winner === 1 ? match.side2 : match.side1;
    const winRow = rows.get(sideKey(winner));
    const loseRow = rows.get(sideKey(loser));
    if (winRow) winRow.wins += 1;
    if (loseRow) loseRow.losses += 1;
  }

  const ranked = order.map((key) => rows.get(key)!);
  const played = ranked.some((row) => row.wins + row.losses > 0);
  if (!played) return ranked;
  return ranked.sort((a, b) => b.wins - a.wins || a.losses - b.losses || a.name.localeCompare(b.name, "ru"));
}

function roundsFrom(matches: Match[], fallback: string): PublicBracketRound[] {
  const byRound = new Map<number, Match[]>();
  for (const match of sortMatches(matches)) {
    const index = match.roundIndex ?? 0;
    const list = byRound.get(index) ?? [];
    list.push(match);
    byRound.set(index, list);
  }
  return [...byRound.entries()]
    .sort(([a], [b]) => a - b)
    .map(([index, roundMatches]) => ({
      index,
      label: roundMatches[0]?.stage || fallback,
      matches: roundMatches.map(toPublicMatch),
    }));
}

export function mergeMatchSnapshots(base: Match[], live: Match[]): Match[] {
  if (live.length === 0) return base;
  const byId = new Map(base.map((match) => [match.id, match]));
  for (const match of live) {
    const previous = byId.get(match.id);
    byId.set(match.id, previous ? { ...previous, ...match } : match);
  }
  const seen = new Set<string>();
  const merged: Match[] = [];
  for (const match of base) {
    merged.push(byId.get(match.id) ?? match);
    seen.add(match.id);
  }
  for (const match of live) {
    if (seen.has(match.id)) continue;
    merged.push(match);
    seen.add(match.id);
  }
  return merged;
}

export function buildPublicBracket(format: TournamentFormat | string, matches: Match[]): PublicBracketView {
  const groupMatches = matches.filter((match) => stageOf(match) === "group");
  const letters = [...new Set(groupMatches.map((match) => groupLetterFromKey(match.bracketKey)).filter(Boolean))].sort();
  const groups = letters.map((letter) => {
    const inGroup = sortMatches(groupMatches.filter((match) => groupLetterFromKey(match.bracketKey) === letter));
    return {
      letter,
      name: `Группа ${letter}`,
      players: standingFrom(inGroup),
      matches: inGroup.filter(isPublicGroupMatch).map(toPublicMatch),
    };
  });

  const playoff = matches.filter((match) => {
    const stage = stageOf(match);
    return stage === "playoff" || (format === "groups_playoff" && stage === "main");
  });
  const main = matches.filter((match) => stageOf(match) === "main");
  const lower = matches.filter((match) => stageOf(match) === "lower");
  const third = matches.find((match) => stageOf(match) === "third_place");
  const grand = matches.find((match) => stageOf(match) === "grand_final");
  const roundRobin = format === "round_robin" ? matches.filter(isCountable) : [];

  return {
    format,
    groups: format === "groups_playoff" || groups.length > 0 ? groups : [],
    playoffRounds: format === "groups_playoff" ? roundsFrom(playoff, "Плей-офф") : [],
    mainRounds: format === "groups_playoff" || format === "round_robin" ? [] : roundsFrom(main, "Сетка"),
    lowerRounds: roundsFrom(lower, "Нижняя сетка"),
    thirdPlace: third ? toPublicMatch(third) : undefined,
    grandFinal: grand ? toPublicMatch(grand) : undefined,
    roundRobinPlayers: format === "round_robin" ? standingFrom(roundRobin) : [],
    roundRobinMatches: format === "round_robin" ? sortMatches(roundRobin).map(toPublicMatch) : [],
  };
}

export function publicBracketHasDraw(view: PublicBracketView) {
  return (
    view.groups.length > 0 ||
    view.playoffRounds.length > 0 ||
    view.mainRounds.length > 0 ||
    view.lowerRounds.length > 0 ||
    Boolean(view.thirdPlace) ||
    Boolean(view.grandFinal) ||
    view.roundRobinMatches.length > 0
  );
}
