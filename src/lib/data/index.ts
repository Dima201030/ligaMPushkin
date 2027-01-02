import { cookies } from "next/headers";
import type {
  CategorySlug,
  ClubEvent,
  NewsPost,
  Player,
  RankingEntry,
  Tournament,
  TournamentStatus,
  TournamentType,
  Venue,
} from "@/lib/types";
import { CLUB, collectedEntryFees, publicCategories } from "@/lib/domain";
import { currentSeasonYear } from "@/lib/season";
import { publicCity } from "@/lib/utils";
import {
  fetchOrganizerTournament,
  fetchOrganizerTournaments,
  fetchTournamentBySlug,
  fetchTournaments,
} from "@/lib/api/tournaments";
import {
  fetchOrganizerBracket,
  fetchOrganizerMatches,
  fetchOrganizerTournamentMatches,
  fetchPlayerMatches,
  fetchTournamentBracket,
  fetchTournamentMatches,
} from "@/lib/api/matches";
import { buildPrintSheet } from "@/lib/print-sheet";
import { fetchAllPlayers, fetchPlayerBySlug, fetchPlayerRatingEvents } from "@/lib/api/players";
import { fetchRankings } from "@/lib/api/rankings";
import {
  fetchEventBySlug,
  fetchEvents,
  fetchNews,
  fetchNewsBySlug,
  fetchPage,
  type CmsPage,
} from "@/lib/api/content";
import { fetchMyRegistrations, fetchSession } from "@/lib/api/auth";
import { fetchClubs } from "@/lib/api/clubs";
import { fetchMyMatches } from "@/lib/api/matches";
import { fetchOrganizerEvents, fetchOrganizerNews } from "@/lib/api/organizer-content";
import { fetchOrganizerPlayersList } from "@/lib/api/organizer-ratings";
import { buildBracketSourceEntries } from "@/lib/bracket-entries";
import { buildHomeNewsFeed } from "@/lib/home-news-feed";

export interface TournamentFilters {
  status?: TournamentStatus | "upcoming" | "all";
  category?: CategorySlug;
  type?: TournamentType;
  year?: number;
  query?: string;
  /** Default: platform catalog across clubs. */
  scope?: "platform" | "club";
}

export const CLUB_VENUES: Venue[] = [
  {
    id: "organizer-venue",
    name: "Площадка организатора",
    address: "",
    courts: 1,
    surface: "hard",
  },
];

async function requestCookieHeader(): Promise<string | undefined> {
  try {
    const jar = await cookies();
    const all = jar.getAll();
    if (!all.length) return undefined;
    return all.map((item) => `${item.name}=${item.value}`).join("; ");
  } catch {
    return undefined;
  }
}

async function tournamentCountsByPlayer(
  tournaments: Tournament[],
  cookie?: string,
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  const pages = await Promise.all(
    tournaments
      .filter((tournament) => tournament.status !== "cancelled" && tournament.clubSlug)
      .map((tournament) =>
        fetchTournamentBySlug(tournament.slug, { cookie, clubSlug: tournament.clubSlug }).catch(() => null),
      ),
  );
  for (const page of pages) {
    if (!page) continue;
    const seen = new Set<string>();
    for (const registration of page.registrations) {
      if (registration.status !== "confirmed") continue;
      for (const id of [registration.playerId, registration.partnerId]) {
        if (!id || seen.has(id)) continue;
        seen.add(id);
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    }
  }
  return counts;
}

export async function getHomeData() {
  const cookie = await requestCookieHeader();
  const [upcoming, rankings, news, events, players, allTournaments, clubs] = await Promise.all([
    fetchTournaments({ status: "upcoming", scope: "platform" }, { cookie }).catch(() => [] as Tournament[]),
    fetchRankings({}, { cookie }).catch(() => null),
    fetchNews({ limit: 50 }, { cookie }).catch(() => [] as NewsPost[]),
    fetchEvents({ limit: 4 }, { cookie }).catch(() => [] as ClubEvent[]),
    fetchAllPlayers({}, { cookie }).catch(() => [] as Player[]),
    fetchTournaments({ status: "all", scope: "platform" }, { cookie }).catch(() => [] as Tournament[]),
    fetchClubs({ cookie, absolute: true }).catch(() => []),
  ]);

  const openOrLive = upcoming.filter((tournament) => tournament.status !== "completed");
  const completed = allTournaments
    .filter((tournament) => tournament.status === "completed")
    .sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt));
  const heroTournament = openOrLive[0] ?? completed[0] ?? allTournaments[0] ?? null;
  const tournamentCounts = await tournamentCountsByPlayer(allTournaments, cookie);
  const recentCompleted = completed.slice(0, 4);
  const matchPages = await Promise.all(
    recentCompleted
      .filter((tournament) => tournament.slug)
      .map((tournament) =>
        fetchTournamentMatches(tournament.slug, { cookie, clubSlug: tournament.clubSlug })
          .then((matches) =>
            matches.map((match) => ({
              ...match,
              tournamentId: tournament.id,
              tournamentSlug: tournament.slug,
              tournamentTitle: tournament.title,
            })),
          )
          .catch(() => [] as Awaited<ReturnType<typeof fetchTournamentMatches>>),
      ),
  );
  const feed = buildHomeNewsFeed({
    news,
    upcoming: openOrLive,
    completed,
    matches: matchPages.flat(),
  });

  return {
    upcoming: openOrLive.filter((tournament) => tournament.status !== "live").slice(0, 8),
    recent: completed.slice(0, 6),
    clubs,
    heroTournament,
    live: [] as Awaited<ReturnType<typeof fetchTournamentMatches>>,
    results: [] as Awaited<ReturnType<typeof fetchTournamentMatches>>,
    top: (rankings?.rows ?? []).slice(0, 10).map((row) => {
      const player = players.find((item) => item.id === row.playerId);
      const tournamentsCount = tournamentCounts.get(row.playerId) ?? 0;
      return player
        ? { ...row, player: { ...row.player, city: publicCity(player.city), tournamentsCount } }
        : { ...row, player: { ...row.player, tournamentsCount } };
    }),
    news: news.slice(0, 3),
    feed,
    events: events.slice(0, 4),
    stats: {
      players: players.length || rankings?.totalPlayers || 0,
      tournaments: allTournaments.length,
      activeTournaments: openOrLive.length,
      completedTournaments: completed.length,
      clubs: clubs.length,
      matches: 0,
      courts: 0,
    },
  };
}

export async function listTournaments(filters: TournamentFilters = {}) {
  const cookie = await requestCookieHeader();
  try {
    return await fetchTournaments(
      {
        status: filters.status ?? "upcoming",
        category: filters.category,
        type: filters.type,
        year: filters.year,
        query: filters.query,
        scope: filters.scope === "club" ? undefined : "platform",
      },
      { cookie },
    );
  } catch {
    return [];
  }
}

/** Same as listTournaments, but reports whether the API request succeeded. */
export async function listTournamentsChecked(
  filters: TournamentFilters = {},
): Promise<{ items: Tournament[]; ok: boolean }> {
  const cookie = await requestCookieHeader();
  const query = {
    status: filters.status ?? "upcoming",
    category: filters.category,
    type: filters.type,
    year: filters.year,
    query: filters.query,
    scope: (filters.scope === "club" ? undefined : "platform") as "platform" | undefined,
  };
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const items = await fetchTournaments(query, { cookie });
      return { items, ok: true };
    } catch {
      if (attempt === 1) return { items: [], ok: false };
    }
  }
  return { items: [], ok: false };
}

export async function getTournamentBySlug(
  slug: string,
  opts?: { clubSlug?: string },
): Promise<Tournament | null> {
  const cookie = await requestCookieHeader();
  try {
    const page = await fetchTournamentBySlug(slug, { cookie, clubSlug: opts?.clubSlug });
    return page?.tournament ?? null;
  } catch {
    return null;
  }
}

export async function getTournamentPage(slug: string, opts?: { clubSlug?: string }) {
  const cookie = await requestCookieHeader();
  try {
    const page = await fetchTournamentBySlug(slug, { cookie, clubSlug: opts?.clubSlug });
    if (!page) return null;
    const { tournament, registrations } = page;
    const similar = (
      await fetchTournaments({ status: "upcoming", scope: "platform" }, { cookie })
    )
      .filter((item) => item.id !== tournament.id && item.category === tournament.category)
      .slice(0, 3);
    let matches = [] as Awaited<ReturnType<typeof fetchTournamentMatches>>;
    try {
      matches = await fetchTournamentMatches(slug, { cookie, clubSlug: opts?.clubSlug ?? tournament.clubSlug });
    } catch {
      matches = [];
    }
    matches = matches.map((match) => ({ ...match, tournamentStatus: tournament.status }));
    let draw = matches;
    try {
      const payload = await fetchTournamentBracket(slug, { cookie, clubSlug: opts?.clubSlug ?? tournament.clubSlug });
      if (payload.matches.length > 0) {
        draw = payload.matches.map((match) => ({ ...match, tournamentStatus: tournament.status }));
      }
    } catch {
      draw = matches;
    }
    return {
      tournament,
      matches,
      draw,
      participants: registrations.map((registration) => ({
        id: registration.id,
        playerId: registration.playerId,
        partnerId: registration.partnerId,
        lookingForPartner: registration.lookingForPartner,
        status: registration.status,
        seed: registration.seed,
        registeredAt: registration.registeredAt,
        player: registration.player
          ? {
              id: registration.player.id,
              slug: registration.player.slug,
              firstName: registration.player.firstName,
              lastName: registration.player.lastName,
              gender: "male" as const,
              birthYear: 0,
              city: "",
              category: registration.player.category,
              rating: registration.player.rating,
              points: 0,
              wins: 0,
              losses: 0,
              tournamentsCount: 0,
              titlesCount: 0,
              bestRank: 0,
              trend: [],
              bio: "",
              memberSince: "",
              status: "active" as const,
            }
          : undefined,
        partner: registration.partner
          ? {
              id: registration.partner.id,
              slug: registration.partner.slug,
              firstName: registration.partner.firstName,
              lastName: registration.partner.lastName,
              gender: "male" as const,
              birthYear: 0,
              city: "",
              category: registration.partner.category,
              rating: registration.partner.rating,
              points: 0,
              wins: 0,
              losses: 0,
              tournamentsCount: 0,
              titlesCount: 0,
              bestRank: 0,
              trend: [],
              bio: "",
              memberSince: "",
              status: "active" as const,
            }
          : undefined,
      })),
      similar,
    };
  } catch {
    return null;
  }
}

export async function loadPublicCategories() {
  const cookie = await requestCookieHeader();
  const [players, tournaments] = await Promise.all([
    fetchAllPlayers({}, { cookie }).catch(() => [] as Player[]),
    fetchTournaments({ status: "all", scope: "platform" }, { cookie }).catch(() => [] as Tournament[]),
  ]);
  return publicCategories([
    ...players.map((player) => player.category),
    ...tournaments.map((tournament) => tournament.category),
  ]);
}

export async function listPlayers(filters: { category?: CategorySlug; query?: string } = {}) {
  const cookie = await requestCookieHeader();
  try {
    return await fetchAllPlayers(
      { category: filters.category, query: filters.query },
      { cookie },
    );
  } catch {
    return [];
  }
}

export async function listPlayersWithRank() {
  const cookie = await requestCookieHeader();
  try {
    const [players, rankings, tournaments] = await Promise.all([
      fetchAllPlayers({}, { cookie }),
      fetchRankings({}, { cookie }),
      fetchTournaments({ status: "all", scope: "platform" }, { cookie }).catch(() => [] as Tournament[]),
    ]);
    const rankById = new Map(rankings.rows.map((row) => [row.playerId, row.position]));
    const tournamentCounts = await tournamentCountsByPlayer(tournaments, cookie);
    return players
      .map((player) => ({
        player: {
          ...player,
          city: publicCity(player.city),
          tournamentsCount: tournamentCounts.get(player.id) ?? 0,
        },
        rank: rankById.get(player.id) ?? 0,
      }))
      .sort((a, b) => {
        if (a.rank && b.rank) return a.rank - b.rank;
        if (a.rank) return -1;
        if (b.rank) return 1;
        return b.player.rating - a.player.rating;
      });
  } catch {
    return [];
  }
}

export async function getPlayerProfile(slug: string) {
  const cookie = await requestCookieHeader();
  try {
    const rawPlayer = await fetchPlayerBySlug(slug, { cookie });
    if (!rawPlayer) return null;
    const player = { ...rawPlayer, city: publicCity(rawPlayer.city) };

    const [globalRankings, categoryRankings, matches, awards, tournaments] = await Promise.all([
      fetchRankings({}, { cookie }),
      fetchRankings({ category: player.category }, { cookie }),
      fetchPlayerMatches(slug, { cookie }).catch(() => []),
      fetchPlayerRatingEvents(slug, { cookie, limit: 50 }).catch(() => []),
      fetchTournaments({ status: "all", scope: "platform" }, { cookie }).catch(() => [] as Tournament[]),
    ]);
    const tournamentCounts = await tournamentCountsByPlayer(tournaments, cookie);
    player.tournamentsCount = tournamentCounts.get(player.id) ?? 0;
    const rank = globalRankings.rows.find((entry) => entry.playerId === player.id)?.position ?? 0;
    const categoryRank =
      categoryRankings.rows.find((entry) => entry.playerId === player.id)?.position ?? 0;
    const orderedMatches = [...matches].sort((a, b) => {
      const aTime = a.scheduledAt ? Date.parse(a.scheduledAt) : Number.NaN;
      const bTime = b.scheduledAt ? Date.parse(b.scheduledAt) : Number.NaN;
      const aOk = Number.isFinite(aTime);
      const bOk = Number.isFinite(bTime);
      if (aOk && bOk && aTime !== bTime) return bTime - aTime;
      if (aOk !== bOk) return aOk ? -1 : 1;
      return b.id.localeCompare(a.id);
    });

    return {
      player,
      matches: orderedMatches,
      awards,
      titles: [] as { year: number; tournamentTitle: string; type: TournamentType; place: 1 | 2 | 3 | 4 }[],
      rank,
      categoryRank,
      categoriesCount: globalRankings.totalPlayers,
      categoryCount: categoryRankings.totalPlayers,
      form: [] as number[],
    };
  } catch {
    return null;
  }
}

export async function getRankingPage(category?: CategorySlug) {
  const cookie = await requestCookieHeader();
  try {
    const [page, players, tournaments] = await Promise.all([
      fetchRankings({ category }, { cookie }),
      fetchAllPlayers({}, { cookie }).catch(() => []),
      fetchTournaments({ status: "all", scope: "platform" }, { cookie }).catch(() => [] as Tournament[]),
    ]);
    const cityById = new Map(players.map((player) => [player.id, publicCity(player.city)]));
    const tournamentCounts = await tournamentCountsByPlayer(tournaments, cookie);
    const rows = page.rows.map((row) => ({
      ...row,
      player: {
        ...row.player,
        city: cityById.get(row.playerId) || row.player.city,
        tournamentsCount: tournamentCounts.get(row.playerId) ?? 0,
      },
    }));
    const total = category
      ? page.totalPlayers
      : (await fetchRankings({}, { cookie })).totalPlayers;
    return {
      ranking: page.ranking as RankingEntry[],
      rows,
      totalPlayers: total,
      season: page.season,
    };
  } catch {
    return {
      ranking: [] as RankingEntry[],
      rows: [],
      totalPlayers: 0,
      season: currentSeasonYear(),
    };
  }
}

export async function listNews(limit?: number) {
  const cookie = await requestCookieHeader();
  try {
    return await fetchNews({ limit: limit ?? 50 }, { cookie });
  } catch {
    return [] as NewsPost[];
  }
}

export async function getNewsBySlug(slug: string): Promise<NewsPost | null> {
  const cookie = await requestCookieHeader();
  try {
    return await fetchNewsBySlug(slug, { cookie });
  } catch {
    return null;
  }
}

export async function listEvents(): Promise<ClubEvent[]> {
  const cookie = await requestCookieHeader();
  try {
    const events = await fetchEvents({ limit: 100 }, { cookie });
    return [...events].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt));
  } catch {
    return [];
  }
}

export async function getEventBySlug(slug: string): Promise<ClubEvent | null> {
  const cookie = await requestCookieHeader();
  try {
    return await fetchEventBySlug(slug, { cookie });
  } catch {
    return null;
  }
}

export async function getCmsPage(slug: string): Promise<CmsPage | null> {
  const cookie = await requestCookieHeader();
  try {
    return await fetchPage(slug, { cookie });
  } catch {
    return null;
  }
}

export async function listArchive(
  filters: { year?: number; category?: CategorySlug; type?: TournamentType } = {},
) {
  const cookie = await requestCookieHeader();
  try {
    return await fetchTournaments(
      {
        status: "completed",
        year: filters.year,
        category: filters.category,
        type: filters.type,
        scope: "platform",
      },
      { cookie },
    );
  } catch {
    return [];
  }
}

export async function getArchiveYears() {
  const cookie = await requestCookieHeader();
  try {
    const tournaments = await fetchTournaments({ status: "all", scope: "platform" }, { cookie });
    return Array.from(new Set(tournaments.map((item) => item.season))).sort((a, b) => b - a);
  } catch {
    return [];
  }
}

export async function getCabinetData() {
  const session = await fetchSession();
  if (!session) {
    return { session: null, player: null, registrations: [], matches: [], upcoming: [], ranking: null, history: [] };
  }
  const cookie = await requestCookieHeader();
  const [registrations, matches, rankings, ratingEvents] = await Promise.all([
    fetchMyRegistrations().catch(() => []),
    fetchMyMatches({ cookie }).catch(() => []),
    fetchRankings({}, { cookie }).catch(() => null),
    session.profile?.slug
      ? apiRequestJson<{
          events: Array<{
            id: string;
            reason: string;
            points_delta: number;
            rating_delta: number;
            rating_after: number;
            created_at: string;
            kind: string;
          }>;
        }>(`/players/${encodeURIComponent(session.profile.slug)}/rating-events?limit=20`, cookie)
      : Promise.resolve(null),
  ]);

  const profile = session.profile;
  const player: Player | null = profile
    ? {
        id: session.user.id,
        slug: profile.slug,
        firstName: session.user.firstName,
        lastName: session.user.lastName,
        gender: "male",
        birthYear: 0,
        city: profile.city,
        category: session.user.level,
        rating: profile.rating,
        points: profile.points,
        wins: profile.wins,
        losses: profile.losses,
        tournamentsCount: 0,
        titlesCount: 0,
        bestRank: 0,
        trend: [],
        bio: profile.bio,
        favoriteClub: profile.favoriteClub,
        playingStyle: profile.playingStyle,
        memberSince: profile.memberSince || "",
        status: (profile.status as Player["status"]) || "active",
        avatarUrl: profile.avatarUrl,
      }
    : null;

  const ranking =
    rankings?.rows.find((row) => row.playerId === session.user.id) ??
    (player
      ? {
          position: 0,
          previousPosition: 0,
          playerId: player.id,
          points: player.points,
          rating: player.rating,
          category: player.category,
        }
      : null);

  const history = (ratingEvents?.events ?? []).map((event) => ({
    id: event.id,
    match: event.kind,
    date: event.created_at,
    delta: event.points_delta || Math.round(event.rating_delta),
    after: event.rating_after,
    reason: event.reason,
  }));

  const statusByTournament = new Map(
    registrations.map((registration) => [registration.tournamentId, registration.tournamentStatus]),
  );
  const stampedMatches = matches.map((match) => ({
    ...match,
    tournamentStatus: statusByTournament.get(match.tournamentId) ?? match.tournamentStatus,
  }));

  return {
    session,
    player,
    registrations,
    matches: stampedMatches,
    upcoming: stampedMatches
      .filter((match) => match.status === "scheduled" || match.status === "live")
      .sort((a, b) => +new Date(a.scheduledAt) - +new Date(b.scheduledAt)),
    ranking,
    history,
  };
}

async function apiRequestJson<T>(path: string, cookie?: string): Promise<T | null> {
  try {
    const { apiRequest } = await import("@/lib/api/client");
    const { response, data } = await apiRequest<T>(path, {
      absolute: typeof window === "undefined",
      headers: cookie ? { Cookie: cookie } : undefined,
    });
    if (!response.ok) return null;
    return data ?? null;
  } catch {
    return null;
  }
}

export async function listOrganizerTournaments() {
  const cookie = await requestCookieHeader();
  try {
    return await fetchOrganizerTournaments({ cookie });
  } catch {
    return [];
  }
}

export async function getOrganizerTournament(id: string) {
  const cookie = await requestCookieHeader();
  try {
    const data = await fetchOrganizerTournament(id, { cookie });
    if (!data) return null;
    const { tournament, registrations, counts } = data;
    const participants = registrations.map((registration) => ({
      registrationId: registration.id,
      playerId: registration.playerId,
      partnerId: registration.partnerId,
      lookingForPartner: registration.lookingForPartner,
      status: registration.status,
      seed: registration.seed,
      registeredAt: registration.registeredAt,
      player: {
        id: registration.player?.id ?? registration.playerId,
        slug: registration.player?.slug ?? registration.playerId,
        firstName: registration.player?.firstName ?? "",
        lastName: registration.player?.lastName ?? "",
        gender: "male" as const,
        birthYear: 0,
        city: "",
        category: (registration.player?.category ?? "challenger") as CategorySlug,
        rating: registration.player?.rating ?? 0,
        points: 0,
        wins: 0,
        losses: 0,
        tournamentsCount: 0,
        titlesCount: 0,
        bestRank: 0,
        trend: [],
        bio: "",
        memberSince: "",
        status: "active" as const,
      },
      partner: registration.partner
        ? {
            id: registration.partner.id,
            slug: registration.partner.slug,
            firstName: registration.partner.firstName,
            lastName: registration.partner.lastName,
            gender: "male" as const,
            birthYear: 0,
            city: "",
            category: registration.partner.category,
            rating: registration.partner.rating,
            points: 0,
            wins: 0,
            losses: 0,
            tournamentsCount: 0,
            titlesCount: 0,
            bestRank: 0,
            trend: [],
            bio: "",
            memberSince: "",
            status: "active" as const,
          }
        : undefined,
    }));
    let matches = [] as Awaited<ReturnType<typeof fetchOrganizerTournamentMatches>>;
    try {
      matches = await fetchOrganizerTournamentMatches(tournament.id, { cookie });
    } catch {
      matches = [];
    }
    matches = matches.map((match) => ({ ...match, tournamentStatus: tournament.status }));
    return {
      tournament,
      participants,
      matches,
      confirmed: counts.confirmed,
      pending: counts.pending,
      waitlist: counts.waitlist,
      revenue: collectedEntryFees(counts.confirmed, tournament.entryFee, tournament.type),
      winners: (tournament.winners ?? []).map((winner) => ({
        ...winner,
        players: winner.playerIds
          .map((playerId) => participants.find((item) => item.playerId === playerId)?.player)
          .filter(Boolean),
      })),
    };
  } catch {
    return null;
  }
}

export async function getOrganizerLiveDesk(id: string) {
  const data = await getOrganizerTournament(id);
  if (!data) return null;
  const cookie = await requestCookieHeader();
  let matches = data.matches;
  let bracket: {
    status: string;
    version: number;
    publishedAt?: string;
    thirdPlace: boolean;
    format: string;
    matchCount: number;
  } = {
    status: "none",
    version: 0,
    thirdPlace: false,
    format: data.tournament.format,
    matchCount: matches.length,
  };
  try {
    const payload = await fetchOrganizerBracket(id, { cookie });
    if (payload.matches.length > 0) matches = payload.matches;
    bracket = payload.bracket;
  } catch {
    // Match list from the tournament card is enough if the bracket endpoint is empty.
  }
  return { ...data, matches, bracket };
}

export async function getOrganizerPrintSheet(id: string) {
  const data = await getOrganizerTournament(id);
  if (!data) return null;
  const cookie = await requestCookieHeader();
  let matches = data.matches;
  let format = data.tournament.format;
  try {
    const bracket = await fetchOrganizerBracket(id, { cookie });
    if (bracket.matches.length > 0) matches = bracket.matches;
    if (bracket.bracket.format) format = bracket.bracket.format as typeof format;
  } catch {
    // Tournament match list is enough when the bracket endpoint is empty.
  }
  return {
    tournament: data.tournament,
    format,
    sheet: buildPrintSheet(format, matches),
  };
}

export async function getMatchDeskSelection(tournamentId?: string) {
  const cookie = await requestCookieHeader();
  try {
    const tournaments = await fetchOrganizerTournaments({ cookie });
    const selected = tournamentId
      ? tournaments.find((item) => item.id === tournamentId) ?? null
      : null;

    // Tournament-scoped desk must use the tournament matches endpoint: the global
    // /organizer/matches list is filtered by X-Club-Slug (default tenant) and
    // drops cross-club team rubbers (e.g. Kaliningrad).
    const matches = (
      selected
        ? await fetchOrganizerTournamentMatches(selected.id, {
            cookie,
            clubSlug: selected.clubSlug,
          })
        : await fetchOrganizerMatches({ cookie })
    ).map((match) => ({
      ...match,
      tournamentStatus:
        selected?.status ??
        tournaments.find((item) => item.id === match.tournamentId)?.status ??
        match.tournamentStatus,
    }));

    const counts = new Map<string, { live: number; scheduled: number; completed: number; total: number }>();
    for (const match of matches) {
      const entry = counts.get(match.tournamentId) ?? { live: 0, scheduled: 0, completed: 0, total: 0 };
      entry.total += 1;
      if (match.status === "live") entry.live += 1;
      else if (match.status === "scheduled") entry.scheduled += 1;
      else if (match.status === "completed" || match.status === "walkover") entry.completed += 1;
      counts.set(match.tournamentId, entry);
    }

    return { tournaments, matches: selected ? matches : [], selected, counts };
  } catch {
    return {
      tournaments: [] as Tournament[],
      matches: [] as Awaited<ReturnType<typeof fetchOrganizerMatches>>,
      selected: null,
      counts: new Map<string, { live: number; scheduled: number; completed: number; total: number }>(),
    };
  }
}

export async function getRatingDesk() {
  const cookie = await requestCookieHeader();
  try {
    const [rankings, players] = await Promise.all([
      fetchRankings({}, { cookie }),
      fetchAllPlayers({}, { cookie }),
    ]);
    return {
      ranking: rankings.rows,
      history: [] as { id: string; match: string; date: string; before: number; delta: number; after: number; reason: string }[],
      audit: [] as { id: string; actor: string; action: string; entity: string; createdAt: string }[],
      players,
    };
  } catch {
    return {
      ranking: [],
      history: [],
      audit: [],
      players: [] as Player[],
    };
  }
}

export async function getContentDesk() {
  const cookie = await requestCookieHeader();
  try {
    const [news, events] = await Promise.all([
      fetchOrganizerNews({ cookie }),
      fetchOrganizerEvents({ cookie }),
    ]);
    return { news, events };
  } catch {
    return { news: [] as NewsPost[], events: [] as ClubEvent[] };
  }
}

export async function getBracketSources() {
  const cookie = await requestCookieHeader();
  try {
    const list = await fetchOrganizerTournaments({ cookie });
    const sources = await Promise.all(
      list.map(async (tournament) => {
        let entries: ReturnType<typeof buildBracketSourceEntries>["entries"] = [];
        let incompletePairs = 0;
        let teamPlayers: {
          id: string;
          firstName: string;
          lastName: string;
          level: string;
          rating: number;
        }[] = [];
        let teamConfig = tournament.teamConfig;
        let slug = tournament.slug;
        try {
          const detail = await fetchOrganizerTournament(tournament.id, { cookie });
          if (detail?.tournament) {
            slug = detail.tournament.slug;
            teamConfig = detail.tournament.teamConfig ?? teamConfig;
          }
          const confirmed = (detail?.registrations ?? []).filter(
            (registration) => registration.status === "confirmed",
          );
          const built = buildBracketSourceEntries(confirmed, tournament.type);
          entries = built.entries;
          incompletePairs = built.incompletePairs;
          if (tournament.type === "teams") {
            const byId = new Map<
              string,
              { id: string; firstName: string; lastName: string; level: string; rating: number }
            >();
            for (const registration of confirmed) {
              if (registration.playerId) {
                byId.set(registration.playerId, {
                  id: registration.playerId,
                  firstName: registration.player?.firstName ?? "",
                  lastName: registration.player?.lastName ?? "",
                  level: registration.player?.category ?? "challenger",
                  rating: registration.player?.rating ?? 0,
                });
              }
              if (registration.partnerId) {
                byId.set(registration.partnerId, {
                  id: registration.partnerId,
                  firstName: registration.partner?.firstName ?? "",
                  lastName: registration.partner?.lastName ?? "",
                  level: registration.partner?.category ?? registration.player?.category ?? "challenger",
                  rating: registration.partner?.rating ?? 0,
                });
              }
            }
            teamPlayers = [...byId.values()];
          }
        } catch {
          entries = [];
          incompletePairs = 0;
          teamPlayers = [];
        }
        return {
          id: tournament.id,
          title: tournament.title,
          slug,
          format: tournament.format,
          type: tournament.type,
          category: tournament.category,
          maxParticipants: tournament.maxParticipants,
          status: tournament.status,
          teamConfig,
          entries,
          incompletePairs,
          teamPlayers,
        };
      }),
    );
    return sources;
  } catch {
    return [];
  }
}

export async function getOrganizerDashboard() {
  const cookie = await requestCookieHeader();
  try {
    const [tournaments, players, rankings, news, events, matches] = await Promise.all([
      fetchOrganizerTournaments({ cookie }),
      fetchAllPlayers({}, { cookie }),
      fetchRankings({}, { cookie }),
      fetchNews({ limit: 10 }, { cookie }),
      fetchEvents({ limit: 10 }, { cookie }),
      fetchOrganizerMatches({ cookie }),
    ]);
    const upcoming = tournaments
      .filter((item) => item.status !== "completed" && item.status !== "cancelled")
      .slice(0, 5);
    return {
      stats: {
        players: players.length,
        activeTournaments: tournaments.filter((item) => item.status === "live").length,
        upcoming: upcoming.length,
        newRegistrations: 0,
        completedMatches: matches.filter(
          (match) => match.status === "completed" || match.status === "walkover",
        ).length,
        missingScores: matches.filter((match) => match.status === "completed" && !match.score).length,
        drafts: tournaments.filter((item) => item.status === "draft").length,
        totalTournaments: tournaments.length,
        hiddenTournaments: tournaments.filter((item) => item.isHidden).length,
      },
      registrations: [] as {
        id: string;
        playerId: string;
        tournamentSlug: string;
        tournamentTitle: string;
        status: "pending" | "confirmed" | "waitlist" | "cancelled" | "rejected";
        createdAt: string;
        player: Player;
      }[],
      tournaments: upcoming,
      results: matches
        .map((match) => ({
          ...match,
          tournamentStatus:
            tournaments.find((item) => item.id === match.tournamentId)?.status ?? match.tournamentStatus,
        }))
        .filter((match) => match.status === "completed" || match.status === "walkover")
        .slice(0, 5),
      audit: [] as { id: string; actor: string; action: string; entity: string; createdAt: string }[],
      ratingHistory: [] as {
        id: string;
        match: string;
        date: string;
        before: number;
        delta: number;
        after: number;
        reason: string;
      }[],
      players,
      matches: matches
        .map((match) => ({
          ...match,
          tournamentStatus:
            tournaments.find((item) => item.id === match.tournamentId)?.status ?? match.tournamentStatus,
        }))
        .filter((match) => match.status === "live" || match.status === "scheduled")
        .slice(0, 8),
      news,
      events,
      top: rankings.rows.slice(0, 5),
    };
  } catch {
    return {
      stats: { players: 0, activeTournaments: 0, upcoming: 0, newRegistrations: 0, completedMatches: 0, missingScores: 0, drafts: 0, totalTournaments: 0, hiddenTournaments: 0 },
      registrations: [],
      tournaments: [] as Tournament[],
      results: [],
      audit: [],
      ratingHistory: [],
      players: [] as Player[],
      matches: [],
      news: [] as NewsPost[],
      events: [] as ClubEvent[],
      top: [],
    };
  }
}

export async function listOrganizerPlayers(query?: string) {
  const cookie = await requestCookieHeader();
  try {
    const rows = await fetchOrganizerPlayersList({ cookie });
    const players: Player[] = rows.map((row) => {
      const birthDate = row.birth_date || undefined;
      const birthYear = birthDate ? Number(birthDate.slice(0, 4)) || 0 : 0;
      const verificationStatus =
        row.verification_status === "approved" || row.verification_status === "rejected"
          ? row.verification_status
          : "pending";
      return {
        id: row.id,
        slug: row.slug,
        firstName: row.first_name,
        lastName: row.last_name,
        gender: "male" as const,
        birthYear,
        birthDate,
        city: row.city || "",
        category: row.level as CategorySlug,
        rating: row.rating,
        points: row.points,
        wins: row.wins,
        losses: row.losses,
        tournamentsCount: 0,
        titlesCount: 0,
        bestRank: 0,
        trend: [],
        bio: row.bio || "",
        favoriteClub: row.favorite_club || "",
        playingStyle: row.playing_style || "",
        memberSince: row.member_since || "",
        status: (row.status as Player["status"]) || "active",
        verificationStatus,
        phone: row.phone ?? undefined,
        email: row.email || undefined,
        isPlaceholder: Boolean(row.is_placeholder) || !row.email,
      };
    });
    const normalized = query?.toLowerCase();
    return players
      .filter((player) =>
        normalized
          ? `${player.firstName} ${player.lastName} ${player.slug}`.toLowerCase().includes(normalized)
          : true,
      )
      .sort((a, b) => a.lastName.localeCompare(b.lastName, "ru"));
  } catch {
    return [];
  }
}
