import type {
  CategorySlug,
  TeamConfig,
  Registration,
  RegistrationStatus,
  Surface,
  Tournament,
  TournamentCreator,
  TournamentImage,
  TournamentFormat,
  TournamentStatus,
  TournamentType,
  Venue,
} from "@/lib/types";
import { resolveCoverUrl } from "@/lib/media";
import { normalizeUuid } from "@/lib/uuid";
import { ApiError, apiRequest, type ApiErrorBody } from "./client";

interface ApiVenue {
  id: string;
  name: string;
  address: string;
  courts: number;
  surface: string;
}

interface ApiCreator {
  id: string;
  first_name: string;
  last_name: string;
  email?: string | null;
}

interface ApiTournament {
  id: string;
  club_id?: string;
  club_slug?: string;
  club_name?: string;
  slug: string;
  title: string;
  description: string;
  type: string;
  category: string;
  surface: string;
  format: string;
  status: string;
  starts_at: string;
  ends_at?: string | null;
  registration_opens_at: string;
  registration_closes_at: string;
  venue: ApiVenue;
  entry_fee: number;
  max_participants: number;
  cover_url?: string | null;
  regulations: string;
  season: number;
  is_hidden?: boolean;
  winners?: { place: number; player_ids: string[] }[];
  suggested_places?: { place: number; player_ids: string[] }[];
  places_mismatch?: boolean;
  confirmed_count?: number;
  waitlist_count?: number;
  created_by_id?: string;
  created_by?: ApiCreator | null;
  team_config?: ApiTeamConfig | null;
}

export interface ApiTeamConfig {
  roster_min: number;
  roster_max: number;
  rubbers: { kind: "singles" | "doubles"; label: string }[];
  win_target: number;
  allow_draw: boolean;
  tiebreak: "games" | "sets" | "none";
  lineup_mode: "blind" | "open";
  player_can_play_multiple: boolean;
  max_rubbers_per_player: number;
  game_target?: number;
}

export function mapTeamConfig(raw: ApiTeamConfig | null | undefined): TeamConfig | undefined {
  if (!raw) return undefined;
  return {
    rosterMin: raw.roster_min,
    rosterMax: raw.roster_max,
    rubbers: (raw.rubbers ?? []).map((item) => ({ kind: item.kind, label: item.label })),
    winTarget: raw.win_target,
    allowDraw: raw.allow_draw,
    tiebreak: raw.tiebreak,
    lineupMode: raw.lineup_mode,
    playerCanPlayMultiple: raw.player_can_play_multiple,
    maxRubbersPerPlayer: raw.max_rubbers_per_player,
    gameTarget: raw.game_target ?? 0,
  };
}

export function serializeTeamConfig(config: TeamConfig): ApiTeamConfig {
  return {
    roster_min: config.rosterMin,
    roster_max: config.rosterMax,
    rubbers: config.rubbers.map((item) => ({ kind: item.kind, label: item.label })),
    win_target: config.winTarget,
    allow_draw: config.allowDraw,
    tiebreak: config.tiebreak,
    lineup_mode: config.lineupMode,
    player_can_play_multiple: config.playerCanPlayMultiple,
    max_rubbers_per_player: config.maxRubbersPerPlayer,
    game_target: config.gameTarget ?? 0,
  };
}

interface ApiTournamentImage {
  id: string;
  url: string;
  created_at: string;
}

interface ApiPlayerBrief {
  id: string;
  slug?: string;
  first_name: string;
  last_name: string;
  level: string;
  rating?: number | null;
}

interface ApiRegistration {
  id: string;
  tournament_id: string;
  player_id: string;
  partner_id?: string | null;
  looking_for_partner: boolean;
  status: string;
  seed?: number | null;
  waitlist_position?: number | null;
  registered_at: string;
  player: ApiPlayerBrief;
  partner?: ApiPlayerBrief | null;
}

function mapVenue(raw: ApiVenue): Venue {
  return {
    id: normalizeUuid(raw.id),
    name: raw.name,
    address: raw.address,
    courts: raw.courts,
    surface: raw.surface as Surface,
  };
}

function mapTournamentImage(raw: ApiTournamentImage): TournamentImage {
  return { id: normalizeUuid(raw.id), url: resolveCoverUrl(raw.url), createdAt: raw.created_at };
}

function mapTournamentCreator(raw?: ApiCreator | null): TournamentCreator | undefined {
  if (!raw?.id) return undefined;
  return {
    id: normalizeUuid(raw.id),
    firstName: raw.first_name?.trim() || "",
    lastName: raw.last_name?.trim() || "",
  };
}

/** Public-safe creator label: name only (never email). */
export function formatTournamentCreatorLabel(creator?: TournamentCreator | null): string {
  if (!creator) return "";
  return `${creator.firstName} ${creator.lastName}`.trim();
}

export function mapTournament(
  raw: ApiTournament,
  participants: Registration[] = [],
  images: ApiTournamentImage[] = [],
): Tournament {
  return {
    id: normalizeUuid(raw.id),
    clubId: raw.club_id ? normalizeUuid(raw.club_id) : undefined,
    clubSlug: raw.club_slug?.trim() || undefined,
    clubName: raw.club_name?.trim() || undefined,
    slug: raw.slug,
    title: raw.title,
    description: raw.description,
    type: raw.type as TournamentType,
    category: raw.category as CategorySlug,
    surface: raw.surface as Surface,
    format: raw.format as TournamentFormat,
    status: raw.status as TournamentStatus,
    startsAt: raw.starts_at,
    endsAt: raw.ends_at ?? undefined,
    registrationOpensAt: raw.registration_opens_at,
    registrationClosesAt: raw.registration_closes_at,
    venue: mapVenue(raw.venue),
    entryFee: raw.entry_fee,
    maxParticipants: raw.max_participants,
    coverUrl: raw.cover_url ? resolveCoverUrl(raw.cover_url) : undefined,
    regulations: raw.regulations,
    participants,
    confirmedCount:
      typeof raw.confirmed_count === "number" && Number.isFinite(raw.confirmed_count)
        ? raw.confirmed_count
        : undefined,
    waitlistCount:
      typeof raw.waitlist_count === "number" && Number.isFinite(raw.waitlist_count)
        ? raw.waitlist_count
        : undefined,
    images: images.map(mapTournamentImage),
    teamConfig: mapTeamConfig(raw.team_config),
    season: raw.season,
    isHidden: raw.is_hidden ?? false,
    createdById: raw.created_by_id ? normalizeUuid(raw.created_by_id) : undefined,
    createdBy: mapTournamentCreator(raw.created_by),
    winners: (raw.winners ?? []).map((winner) => ({
      place: winner.place as 1 | 2 | 3 | 4,
      playerIds: (winner.player_ids ?? []).map((id) => normalizeUuid(id)),
    })),
    suggestedPlaces: (raw.suggested_places ?? []).map((winner) => ({
      place: winner.place as 1 | 2 | 3 | 4,
      playerIds: (winner.player_ids ?? []).map((id) => normalizeUuid(id)),
    })),
    placesMismatch: Boolean(raw.places_mismatch),
  };
}

/**
 * Occupying seats for capacity UI: pending + confirmed registration rows.
 * List endpoints omit participants and send confirmedCount instead.
 * One row = one seat (player or doubles/mixed pair).
 */
export function tournamentOccupiedCount(tournament: Tournament): number {
  if (tournament.participants.length > 0) {
    return tournament.participants.filter(
      (item) => item.status === "confirmed" || item.status === "pending",
    ).length;
  }
  if (typeof tournament.confirmedCount === "number") {
    return tournament.confirmedCount;
  }
  return 0;
}

/** Free seats for capacity plaques. One seat is one player or one pair. */
export function tournamentFreeSpots(tournament: Tournament): number {
  return Math.max(0, tournament.maxParticipants - tournamentOccupiedCount(tournament));
}

/** Waitlist size from the list payload, or from loaded registrations. */
export function tournamentWaitlistCount(tournament: Tournament): number {
  if (typeof tournament.waitlistCount === "number" && Number.isFinite(tournament.waitlistCount)) {
    return Math.max(0, tournament.waitlistCount);
  }
  return tournament.participants.filter((item) => item.status === "waitlist").length;
}

/** Registration plaques stay on the card while the calendar still talks about seats. */
export function showsRegistrationCapacity(status: Tournament["status"]): boolean {
  return (
    status === "registration_soon" ||
    status === "registration_open" ||
    status === "registration_closed" ||
    status === "scheduled"
  );
}

export function mapRegistration(raw: ApiRegistration): Registration & {
  id: string;
  player?: { id: string; firstName: string; lastName: string; level: string; slug: string; category: CategorySlug; rating: number };
  partner?: { id: string; firstName: string; lastName: string; level: string; slug: string; category: CategorySlug; rating: number };
} {
  const player = {
    id: normalizeUuid(raw.player.id),
    firstName: raw.player.first_name,
    lastName: raw.player.last_name,
    level: raw.player.level,
    slug: raw.player.slug?.trim() || normalizeUuid(raw.player.id),
    category: raw.player.level as CategorySlug,
    rating: typeof raw.player.rating === "number" ? raw.player.rating : 0,
  };
  const partner = raw.partner
    ? {
        id: normalizeUuid(raw.partner.id),
        firstName: raw.partner.first_name,
        lastName: raw.partner.last_name,
        level: raw.partner.level,
        slug: raw.partner.slug?.trim() || normalizeUuid(raw.partner.id),
        category: raw.partner.level as CategorySlug,
        rating: typeof raw.partner.rating === "number" ? raw.partner.rating : 0,
      }
    : undefined;
  return {
    id: normalizeUuid(raw.id),
    playerId: normalizeUuid(raw.player_id),
    partnerId: raw.partner_id ? normalizeUuid(raw.partner_id) : undefined,
    lookingForPartner: raw.looking_for_partner,
    status: raw.status as RegistrationStatus,
    seed: raw.seed ?? undefined,
    registeredAt: raw.registered_at,
    player,
    partner,
  };
}

async function throwIfNotOk(response: Response, data: ApiErrorBody | undefined, fallback: string) {
  if (response.ok) return;
  throw new ApiError(response.status, data?.code, data?.message ?? fallback);
}

export type TournamentListFilters = {
  status?: TournamentStatus | "upcoming" | "all";
  category?: CategorySlug;
  type?: TournamentType;
  year?: number;
  query?: string;
  /** Cross-club catalog — no club switcher; club travels on each tournament. */
  scope?: "platform";
};

function listQuery(filters: TournamentListFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.category) params.set("category", filters.category);
  if (filters.type) params.set("type", filters.type);
  if (filters.year) params.set("year", String(filters.year));
  if (filters.query) params.set("q", filters.query);
  if (filters.scope === "platform") params.set("scope", "platform");
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchTournaments(
  filters: TournamentListFilters = {},
  opts?: { cookie?: string; clubSlug?: string },
): Promise<Tournament[]> {
  const { response, data } = await apiRequest<{ tournaments: ApiTournament[] }>(
    `/tournaments${listQuery(filters)}`,
    {
      absolute: typeof window === "undefined",
      clubSlug: opts?.clubSlug,
      headers: opts?.cookie ? { Cookie: opts.cookie } : undefined,
    },
  );
  await throwIfNotOk(response, data as ApiErrorBody | undefined, "Не удалось загрузить турниры");
  return (data?.tournaments ?? []).map((item) => mapTournament(item));
}

export async function fetchTournamentBySlug(
  slug: string,
  opts?: { cookie?: string; clubSlug?: string },
): Promise<{ tournament: Tournament; registrations: ReturnType<typeof mapRegistration>[] } | null> {
  const { response, data } = await apiRequest<{
    tournament: ApiTournament;
    registrations: ApiRegistration[];
    images: ApiTournamentImage[];
  }>(`/tournaments/${encodeURIComponent(slug)}`, {
    absolute: typeof window === "undefined",
    clubSlug: opts?.clubSlug,
    headers: opts?.cookie ? { Cookie: opts.cookie } : undefined,
  });
  if (response.status === 404) return null;
  await throwIfNotOk(response, data as ApiErrorBody | undefined, "Не удалось загрузить турнир");
  if (!data?.tournament) return null;
  const registrations = (data.registrations ?? []).map(mapRegistration);
  const participants: Registration[] = registrations.map((item) => ({
    playerId: item.playerId,
    partnerId: item.partnerId,
    lookingForPartner: item.lookingForPartner,
    status: item.status,
    seed: item.seed,
    registeredAt: item.registeredAt,
  }));
  return {
    tournament: mapTournament(data.tournament, participants, data.images ?? []),
    registrations,
  };
}

export async function fetchOrganizerTournaments(opts?: { cookie?: string }): Promise<Tournament[]> {
  const { response, data } = await apiRequest<{ tournaments: ApiTournament[] }>(
    "/organizer/tournaments",
    {
      absolute: typeof window === "undefined",
      headers: opts?.cookie ? { Cookie: opts.cookie } : undefined,
    },
  );
  await throwIfNotOk(response, data as ApiErrorBody | undefined, "Не удалось загрузить турниры");
  return (data?.tournaments ?? []).map((item) => mapTournament(item));
}

export async function fetchOrganizerTournament(
  id: string,
  opts?: { cookie?: string },
): Promise<{
  tournament: Tournament;
  registrations: ReturnType<typeof mapRegistration>[];
  counts: { confirmed: number; pending: number; waitlist: number };
} | null> {
  const { response, data } = await apiRequest<{
    tournament: ApiTournament;
    registrations: ApiRegistration[];
    images: ApiTournamentImage[];
    counts: { confirmed: number; pending: number; waitlist: number };
  }>(`/organizer/tournaments/${encodeURIComponent(id)}`, {
    absolute: typeof window === "undefined",
    headers: opts?.cookie ? { Cookie: opts.cookie } : undefined,
  });
  if (response.status === 404) return null;
  await throwIfNotOk(response, data as ApiErrorBody | undefined, "Не удалось загрузить турнир");
  if (!data?.tournament) return null;
  const registrations = (data.registrations ?? []).map(mapRegistration);
  const participants: Registration[] = registrations.map((item) => ({
    playerId: item.playerId,
    partnerId: item.partnerId,
    lookingForPartner: item.lookingForPartner,
    status: item.status,
    seed: item.seed,
    registeredAt: item.registeredAt,
  }));
  return {
    tournament: mapTournament(data.tournament, participants, data.images ?? []),
    registrations,
    counts: data.counts ?? { confirmed: 0, pending: 0, waitlist: 0 },
  };
}

export type CreateTournamentInput = {
  title: string;
  description: string;
  type: TournamentType;
  category: CategorySlug;
  surface: Surface;
  format: TournamentFormat;
  status: TournamentStatus;
  startsAt: string;
  endsAt?: string;
  registrationOpensAt?: string;
  registrationClosesAt: string;
  venueName?: string;
  venueAddress?: string;
  venueCourts?: number;
  venueSurface?: Surface;
  entryFee: number;
  maxParticipants: number;
  coverUrl?: string;
  regulations: string;
  season?: number;
  teamConfig?: TeamConfig;
  /** Optional public creator; empty string clears. Omit to keep API default/existing. */
  createdById?: string;
  /** Club on the tournament card — not a global current-club switcher. */
  clubId?: string;
  clubSlug?: string;
};

export async function createOrganizerTournament(
  input: CreateTournamentInput,
): Promise<{ ok: true; tournament: Tournament } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ tournament: ApiTournament } & ApiErrorBody>(
    "/organizer/tournaments",
    {
      method: "POST",
      clubSlug: input.clubSlug,
      body: JSON.stringify({
        title: input.title,
        description: input.description,
        type: input.type,
        category: input.category,
        surface: input.surface,
        format: input.format,
        status: input.status,
        starts_at: input.startsAt,
        ends_at: input.endsAt,
        registration_opens_at: input.registrationOpensAt,
        registration_closes_at: input.registrationClosesAt,
        venue_name: input.venueName,
        venue_address: input.venueAddress,
        venue_courts: input.venueCourts,
        venue_surface: input.venueSurface,
        entry_fee: input.entryFee,
        max_participants: input.maxParticipants,
        cover_url: input.coverUrl,
        regulations: input.regulations,
        season: input.season,
        team_config: input.teamConfig ? serializeTeamConfig(input.teamConfig) : undefined,
        created_by_id: input.createdById !== undefined ? input.createdById : undefined,
        club_id: input.clubId,
        club_slug: input.clubSlug,
      }),
    },
  );
  if (response.status === 201 && data?.tournament) {
    return { ok: true, tournament: mapTournament(data.tournament) };
  }
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось создать турнир",
  };
}

export async function updateOrganizerTournament(
  id: string,
  input: Partial<CreateTournamentInput> & { status?: TournamentStatus },
): Promise<{ ok: true; tournament: Tournament } | { ok: false; error: string }> {
  const body: Record<string, unknown> = {};
  if (input.title !== undefined) body.title = input.title;
  if (input.description !== undefined) body.description = input.description;
  if (input.type !== undefined) body.type = input.type;
  if (input.category !== undefined) body.category = input.category;
  if (input.surface !== undefined) body.surface = input.surface;
  if (input.format !== undefined) body.format = input.format;
  if (input.status !== undefined) body.status = input.status;
  if (input.startsAt !== undefined) body.starts_at = input.startsAt;
  if (input.endsAt !== undefined) body.ends_at = input.endsAt;
  if (input.registrationOpensAt !== undefined) body.registration_opens_at = input.registrationOpensAt;
  if (input.registrationClosesAt !== undefined) body.registration_closes_at = input.registrationClosesAt;
  if (input.venueName !== undefined) body.venue_name = input.venueName;
  if (input.venueAddress !== undefined) body.venue_address = input.venueAddress;
  if (input.venueCourts !== undefined) body.venue_courts = input.venueCourts;
  if (input.venueSurface !== undefined) body.venue_surface = input.venueSurface;
  if (input.entryFee !== undefined) body.entry_fee = input.entryFee;
  if (input.maxParticipants !== undefined) body.max_participants = input.maxParticipants;
  if (input.coverUrl !== undefined) body.cover_url = input.coverUrl;
  if (input.regulations !== undefined) body.regulations = input.regulations;
  if (input.season !== undefined) body.season = input.season;
  if (input.teamConfig !== undefined) body.team_config = serializeTeamConfig(input.teamConfig);
  if (input.createdById !== undefined) body.created_by_id = input.createdById;

  const { response, data } = await apiRequest<{ tournament: ApiTournament } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      clubSlug: input.clubSlug,
      body: JSON.stringify(body),
    },
  );
  if (response.ok && data?.tournament) {
    return { ok: true, tournament: mapTournament(data.tournament) };
  }
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось обновить турнир",
  };
}

export async function resetOrganizerTournament(
  id: string,
  scope: "bracket" | "matches" | "play",
  confirmPhrase: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(id)}/reset/${encodeURIComponent(scope)}`,
    {
      method: "POST",
      body: JSON.stringify({ confirm_phrase: confirmPhrase }),
    },
  );
  if (response.ok) return { ok: true };
  return {
    ok: false,
    error: data?.message ?? "Не удалось выполнить сброс",
  };
}

export async function deleteOrganizerTournament(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody & { message?: string }>(
    `/organizer/tournaments/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  if (response.status === 204 || response.ok) return { ok: true };
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось удалить турнир",
  };
}

export async function setOrganizerTournamentVisibility(
  id: string,
  hidden: boolean,
): Promise<{ ok: true; hidden: boolean } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ hidden: boolean } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(id)}/visibility`,
    {
      method: "POST",
      body: JSON.stringify({ hidden }),
    },
  );
  if (response.ok && data && typeof data.hidden === "boolean") {
    return { ok: true, hidden: data.hidden };
  }
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось изменить видимость",
  };
}

export async function saveTournamentPlaces(
  id: string,
  places: { place: 1 | 2 | 3 | 4; playerIds: string[] }[],
): Promise<{ ok: true; winners: { place: 1 | 2 | 3 | 4; playerIds: string[] }[] } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{
    places?: { place: number; player_ids: string[] }[];
  } & ApiErrorBody>(`/organizer/tournaments/${encodeURIComponent(id)}/places`, {
    method: "PUT",
    body: JSON.stringify({
      places: places
        .filter((place) => place.playerIds.length > 0)
        .map((place) => ({ place: place.place, player_ids: place.playerIds })),
    }),
  });
  if (response.ok) {
    return {
      ok: true,
      winners: (data?.places ?? []).map((place) => ({
        place: place.place as 1 | 2 | 3 | 4,
        playerIds: (place.player_ids ?? []).map((id) => normalizeUuid(id)),
      })),
    };
  }
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось сохранить призёров",
  };
}

export async function createRegistration(
  slug: string,
  body?: { partnerId?: string; lookingForPartner?: boolean; clubSlug?: string },
): Promise<{ ok: true; status: RegistrationStatus } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ registration: ApiRegistration } & ApiErrorBody>(
    `/tournaments/${encodeURIComponent(slug)}/registrations`,
    {
      method: "POST",
      clubSlug: body?.clubSlug,
      body: JSON.stringify({
        partner_id: body?.partnerId,
        looking_for_partner: body?.lookingForPartner ?? false,
      }),
    },
  );
  if (response.status === 201 && data && "registration" in data && data.registration) {
    return { ok: true, status: data.registration.status as RegistrationStatus };
  }
  const errBody = data as ApiErrorBody | undefined;
  if (response.status === 403) {
    if (errBody?.code === "email_unverified") {
      return {
        ok: false,
        error:
          "Подтвердите email по ссылке из письма. Пока адрес не подтверждён, запись на турнир недоступна.",
      };
    }
    return {
      ok: false,
      error:
        errBody?.code === "profile_unverified"
          ? "Организатор ещё не подтвердил ваш профиль. После проверки ФИО, даты рождения и уровня запись станет доступна."
          : errBody?.message ?? "Сейчас записаться нельзя. Если аккаунт только что создан, дождитесь подтверждения организатором.",
    };
  }
  return {
    ok: false,
    error: errBody?.message ?? "Не удалось подать заявку",
  };
}

export async function cancelRegistration(
  slug: string,
  opts?: { clubSlug?: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/tournaments/${encodeURIComponent(slug)}/registrations/me`,
    { method: "DELETE", clubSlug: opts?.clubSlug },
  );
  if (response.ok) return { ok: true };
  return {
    ok: false,
    error: data?.message ?? "Не удалось отменить заявку",
  };
}

export async function updateOrganizerRegistrationStatus(
  tournamentId: string,
  registrationId: string,
  status: RegistrationStatus,
): Promise<{ ok: true; status: RegistrationStatus } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ registration: ApiRegistration } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/registrations/${encodeURIComponent(registrationId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
  if (response.ok && data && "registration" in data && data.registration) {
    return { ok: true, status: data.registration.status as RegistrationStatus };
  }
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось обновить статус заявки",
  };
}

export async function hardRemoveOrganizerRegistration(
  tournamentId: string,
  registrationId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ ok?: boolean } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/registrations/${encodeURIComponent(registrationId)}`,
    { method: "DELETE" },
  );
  if (response.ok) return { ok: true };
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось удалить заявку",
  };
}

export async function addOrganizerRegistration(
  tournamentId: string,
  input: { playerId: string; partnerId?: string; lookingForPartner?: boolean },
): Promise<{ ok: true; status: RegistrationStatus } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ registration: ApiRegistration } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/registrations`,
    {
      method: "POST",
      body: JSON.stringify({
        player_id: input.playerId,
        partner_id: input.partnerId,
        looking_for_partner: input.lookingForPartner ?? false,
      }),
    },
  );
  if (response.status === 201 && data && "registration" in data && data.registration) {
    return { ok: true, status: data.registration.status as RegistrationStatus };
  }
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось добавить участника",
  };
}

export async function updateOrganizerRegistrationPair(
  tournamentId: string,
  registrationId: string,
  input: { partnerId?: string; lookingForPartner?: boolean },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ registration: ApiRegistration } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/registrations/${encodeURIComponent(registrationId)}/pair`,
    {
      method: "PUT",
      body: JSON.stringify({
        partner_id: input.partnerId ?? null,
        looking_for_partner: input.lookingForPartner ?? false,
      }),
    },
  );
  if (response.ok && data && "registration" in data && data.registration) {
    return { ok: true };
  }
  return {
    ok: false,
    error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось обновить пару",
  };
}

export async function uploadTournamentCover(
  tournamentId: string,
  file: File,
): Promise<{ ok: true; coverUrl: string } | { ok: false; error: string }> {
  const body = new FormData();
  body.append("file", file);
  const { response, data } = await apiRequest<{ cover_url?: string | null } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/cover`,
    { method: "POST", body },
  );
  if (!response.ok || !data?.cover_url) {
    return { ok: false, error: data?.message ?? "Не удалось загрузить обложку" };
  }
  return { ok: true, coverUrl: resolveCoverUrl(data.cover_url) };
}

export async function deleteTournamentCover(
  tournamentId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/cover`,
    { method: "DELETE" },
  );
  if (!response.ok) {
    return { ok: false, error: data?.message ?? "Не удалось удалить обложку" };
  }
  return { ok: true };
}

export async function uploadTournamentImage(
  tournamentId: string,
  file: File,
): Promise<{ ok: true; image: TournamentImage } | { ok: false; error: string }> {
  const body = new FormData();
  body.append("file", file);
  const { response, data } = await apiRequest<{ image: ApiTournamentImage } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/images`,
    { method: "POST", body },
  );
  if (!response.ok || !data?.image) {
    return { ok: false, error: data?.message ?? "Не удалось загрузить изображение" };
  }
  return { ok: true, image: mapTournamentImage(data.image) };
}

export async function deleteTournamentImage(
  tournamentId: string,
  imageId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/images/${encodeURIComponent(imageId)}`,
    { method: "DELETE" },
  );
  if (!response.ok) {
    return { ok: false, error: data?.message ?? "Не удалось удалить изображение" };
  }
  return { ok: true };
}
