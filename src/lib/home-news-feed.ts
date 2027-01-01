import { tournamentPath } from "@/lib/club/tenant";
import { publicSideView } from "@/lib/public-bracket";
import type { Match, NewsPost, Tournament } from "@/lib/types";
import { userMediaSrc } from "@/lib/media";

export type HomeNewsKind = "upcoming" | "info" | "story" | "results" | "match" | "grand_slam";

export interface HomeNewsFeedItem {
  id: string;
  kind: HomeNewsKind;
  title: string;
  excerpt: string;
  href: string;
  imageUrl?: string;
  tournamentId?: string;
  at: string;
  label: string;
}

export interface HomeNewsFeed {
  items: HomeNewsFeedItem[];
}

const KIND_ORDER: HomeNewsKind[] = ["info", "upcoming", "results", "match", "story", "grand_slam"];

const KIND_LABEL: Record<HomeNewsKind, string> = {
  upcoming: "Предстоящий турнир",
  info: "Полезная информация",
  story: "История",
  results: "Результаты",
  match: "Результат матча",
  grand_slam: "Большой шлем",
};

const GRAND_SLAM_RE =
  /большой шлем|grand slam|australian open|roland[-\s]?garros|wimbledon|уимблдон|us open|открытый чемпионат австралии|ролан[-\s]?гаррос/i;
const RESULTS_RE = /результат|итог|как прошл|марафон|побед/i;
const INFO_RE = /расписан|календар|полезн|правил|регламент/i;
const UPCOMING_RE = /скоро|анонс|предстоя|набор|выезд/i;

const FEED_LIMIT = 8;
const MATCH_LIMIT = 3;

export function classifyNewsKind(post: Pick<NewsPost, "title" | "excerpt" | "tag">): HomeNewsKind {
  const blob = `${post.tag} ${post.title} ${post.excerpt}`;
  if (GRAND_SLAM_RE.test(blob)) return "grand_slam";
  if (RESULTS_RE.test(blob)) return "results";
  if (INFO_RE.test(blob)) return "info";
  if (UPCOMING_RE.test(blob)) return "upcoming";
  return "story";
}

function moscowParts(value: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Moscow",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(value);
  const read = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return {
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    weekday: read("weekday"),
  };
}

const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function moscowWeekStart(now: Date): number {
  const parts = moscowParts(now);
  const weekday = WEEKDAY_INDEX[parts.weekday] ?? 1;
  const utcGuess = Date.UTC(parts.year, parts.month - 1, parts.day) - (weekday - 1) * 86_400_000;
  const start = new Date(utcGuess);
  const startParts = moscowParts(start);
  return Date.UTC(startParts.year, startParts.month - 1, startParts.day);
}

export function isInMoscowWeek(iso: string, now: Date): boolean {
  const stamp = Date.parse(iso);
  if (!Number.isFinite(stamp)) return false;
  const parts = moscowParts(new Date(stamp));
  const day = Date.UTC(parts.year, parts.month - 1, parts.day);
  const start = moscowWeekStart(now);
  return day >= start && day < start + 7 * 86_400_000;
}

function newsItem(post: NewsPost): HomeNewsFeedItem | null {
  const title = post.title.trim();
  if (!title || !post.slug) return null;
  const kind = classifyNewsKind(post);
  const excerpt = post.excerpt.trim() && post.excerpt.trim() !== title ? post.excerpt.trim() : "";
  return {
    id: `news:${post.id}`,
    kind,
    title,
    excerpt,
    href: `/news/${post.slug}`,
    imageUrl: userMediaSrc(post.coverUrl),
    at: post.publishedAt,
    label: KIND_LABEL[kind],
  };
}

function upcomingItem(tournament: Tournament): HomeNewsFeedItem | null {
  if (!tournament.slug || !tournament.title.trim()) return null;
  if (tournament.status === "completed" || tournament.status === "cancelled" || tournament.status === "draft") {
    return null;
  }
  return {
    id: `upcoming:${tournament.id}`,
    kind: "upcoming",
    title: tournament.title.trim(),
    excerpt: tournament.clubName?.trim() || "",
    href: tournamentPath(tournament.clubSlug, tournament.slug),
    imageUrl: userMediaSrc(tournament.coverUrl),
    tournamentId: tournament.id,
    at: tournament.startsAt,
    label: KIND_LABEL.upcoming,
  };
}

function resultItem(tournament: Tournament): HomeNewsFeedItem | null {
  if (tournament.status !== "completed" || !tournament.slug || !tournament.title.trim()) return null;
  return {
    id: `results:${tournament.id}`,
    kind: "results",
    title: tournament.title.trim(),
    excerpt: "Турнир завершён",
    href: tournamentPath(tournament.clubSlug, tournament.slug),
    imageUrl: userMediaSrc(tournament.coverUrl),
    tournamentId: tournament.id,
    at: tournament.endsAt || tournament.startsAt,
    label: KIND_LABEL.results,
  };
}

function sideName(match: Match, side: 1 | 2): string | null {
  const view = publicSideView(side === 1 ? match.side1 : match.side2, side === 1 ? match.side1Bye : match.side2Bye, false);
  if (view.waiting || view.empty || view.name === "Пропуск") return null;
  return view.name;
}

function matchRank(match: Match): number {
  const stage = `${match.stage} ${match.round}`.toLowerCase();
  if (stage.includes("финал") && !stage.includes("полу") && !stage.includes("/")) return 0;
  if (stage.includes("полуфинал")) return 1;
  if (match.bracketStage === "playoff" || stage.includes("playoff")) return 2;
  return 3;
}

function matchItem(match: Match, tournaments: Tournament[]): HomeNewsFeedItem | null {
  if (match.isBye || match.status === "bye" || match.status === "cancelled") return null;
  if (match.status !== "completed" && match.status !== "walkover") return null;
  const score = match.score?.trim();
  if (!score) return null;
  const left = sideName(match, 1);
  const right = sideName(match, 2);
  if (!left || !right) return null;
  const tournament = tournaments.find((item) => item.slug === match.tournamentSlug || item.id === match.tournamentId);
  const href = tournament
    ? tournamentPath(tournament.clubSlug, tournament.slug)
    : match.tournamentSlug
      ? tournamentPath(undefined, match.tournamentSlug)
      : "/tournaments";
  const round = match.stage?.trim();
  return {
    id: `match:${match.id}`,
    kind: "match",
    title: `${left} — ${right}`,
    excerpt: [score, match.tournamentTitle, round].filter(Boolean).join(" · "),
    href,
    imageUrl: userMediaSrc(tournament?.coverUrl),
    tournamentId: tournament?.id,
    at: match.scheduledAt || tournament?.startsAt || "",
    label: KIND_LABEL.match,
  };
}

function byDateDesc(a: HomeNewsFeedItem, b: HomeNewsFeedItem) {
  return Date.parse(b.at || "") - Date.parse(a.at || "") || a.id.localeCompare(b.id);
}

function mixKinds(items: HomeNewsFeedItem[], limit: number): HomeNewsFeedItem[] {
  const buckets = new Map<HomeNewsKind, HomeNewsFeedItem[]>();
  for (const kind of KIND_ORDER) buckets.set(kind, []);
  for (const item of items) {
    buckets.get(item.kind)?.push(item);
  }
  for (const [kind, bucket] of buckets) {
    if (kind === "match") continue;
    if (kind === "upcoming") {
      bucket.sort((a, b) => {
        const aTour = a.id.startsWith("upcoming:");
        const bTour = b.id.startsWith("upcoming:");
        if (aTour !== bTour) return aTour ? -1 : 1;
        if (aTour) return Date.parse(a.at || "") - Date.parse(b.at || "") || a.id.localeCompare(b.id);
        return byDateDesc(a, b);
      });
    } else {
      bucket.sort(byDateDesc);
    }
  }

  const mixed: HomeNewsFeedItem[] = [];
  const seen = new Set<string>();
  while (mixed.length < limit) {
    let added = false;
    for (const kind of KIND_ORDER) {
      const next = buckets.get(kind)?.shift();
      if (!next || seen.has(next.id)) continue;
      mixed.push(next);
      seen.add(next.id);
      added = true;
      if (mixed.length >= limit) break;
    }
    if (!added) break;
  }
  return mixed;
}

export function buildHomeNewsFeed(input: {
  now?: Date;
  news: NewsPost[];
  upcoming: Tournament[];
  completed: Tournament[];
  matches: Match[];
}): HomeNewsFeed {
  const now = input.now ?? new Date();
  const tournaments = [...input.upcoming, ...input.completed];
  const collected: HomeNewsFeedItem[] = [];

  for (const post of input.news) {
    const item = newsItem(post);
    if (item) collected.push(item);
  }
  for (const tournament of input.upcoming) {
    const item = upcomingItem(tournament);
    if (item) collected.push(item);
  }
  for (const tournament of input.completed) {
    const item = resultItem(tournament);
    if (item) collected.push(item);
  }

  const rankedMatches = [...input.matches].sort((a, b) => matchRank(a) - matchRank(b));
  let matchCount = 0;
  for (const match of rankedMatches) {
    if (matchCount >= MATCH_LIMIT) break;
    const item = matchItem(match, tournaments);
    if (!item) continue;
    collected.push(item);
    matchCount += 1;
  }

  const unique: HomeNewsFeedItem[] = [];
  const seenHref = new Set<string>();
  for (const item of collected) {
    const key = `${item.kind}:${item.href}:${item.title}`;
    if (seenHref.has(key)) continue;
    seenHref.add(key);
    unique.push(item);
  }

  const week = unique.filter((item) => isInMoscowWeek(item.at, now));
  const older = unique.filter((item) => !isInMoscowWeek(item.at, now));
  const mixedWeek = mixKinds(week, FEED_LIMIT);
  const mixedOlder = mixKinds(older, FEED_LIMIT);
  const items: HomeNewsFeedItem[] = [...mixedWeek];
  const used = new Set(items.map((item) => item.id));
  for (const item of mixedOlder) {
    if (items.length >= FEED_LIMIT) break;
    if (used.has(item.id)) continue;
    items.push(item);
    used.add(item.id);
  }

  return { items };
}
