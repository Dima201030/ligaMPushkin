import type {
  CategorySlug,
  MatchStatus,
  Team,
  TeamLineupPlayer,
  TeamMember,
  TeamRubber,
  TeamTie,
  TeamTieTeam,
} from "@/lib/types";
import { normalizeUuid } from "@/lib/uuid";
import { ApiError, apiRequest, type ApiErrorBody } from "./client";

interface ApiTeamMember {
  playerId: string;
  firstName: string;
  lastName: string;
  slug: string;
  level: string;
  rating: number;
  role: "main" | "reserve";
}

interface ApiTeam {
  id: string;
  name: string;
  seed?: number | null;
  captainId?: string;
  status: "active" | "withdrawn";
  members: ApiTeamMember[];
}

interface ApiTieTeam {
  id: string;
  name: string;
  seed?: number | null;
}

interface ApiLineupPlayer {
  playerId: string;
  firstName: string;
  lastName: string;
}

interface ApiRubber {
  id: string;
  position: number;
  kind: "singles" | "doubles";
  label: string;
  matchId?: string;
  home: ApiLineupPlayer[];
  away: ApiLineupPlayer[];
  status?: string;
  winnerSide?: number;
  scoreText?: string;
  scoreSets?: { side1: number; side2: number }[];
  scheduledAt?: string;
  court?: string;
}

interface ApiTie {
  id: string;
  bracketKey: string;
  stage: string;
  roundIndex: number;
  roundLabel: string;
  position: number;
  homeTeam?: ApiTieTeam | null;
  awayTeam?: ApiTieTeam | null;
  status: string;
  scheduledAt?: string;
  court?: string;
  homePoints: number;
  awayPoints: number;
  winnerTeamId?: string;
  version: number;
  homeLineupPublished: boolean;
  awayLineupPublished: boolean;
  lineupHidden?: boolean;
  rubbers: ApiRubber[];
}

function mapMember(raw: ApiTeamMember): TeamMember {
  return {
    playerId: normalizeUuid(raw.playerId),
    firstName: raw.firstName,
    lastName: raw.lastName,
    slug: raw.slug,
    level: raw.level as CategorySlug,
    rating: raw.rating,
    role: raw.role,
  };
}

function mapTeam(raw: ApiTeam): Team {
  return {
    id: normalizeUuid(raw.id),
    name: raw.name,
    seed: raw.seed ?? undefined,
    captainId: raw.captainId ? normalizeUuid(raw.captainId) : undefined,
    status: raw.status,
    members: (raw.members ?? []).map(mapMember),
  };
}

function mapLineupPlayer(raw: ApiLineupPlayer): TeamLineupPlayer {
  return {
    playerId: normalizeUuid(raw.playerId),
    firstName: raw.firstName,
    lastName: raw.lastName,
  };
}

function mapTieTeam(raw: ApiTieTeam): TeamTieTeam {
  return { id: normalizeUuid(raw.id), name: raw.name, seed: raw.seed ?? undefined };
}

function mapRubber(raw: ApiRubber): TeamRubber {
  return {
    id: normalizeUuid(raw.id),
    position: raw.position,
    kind: raw.kind,
    label: raw.label,
    matchId: raw.matchId ? normalizeUuid(raw.matchId) : undefined,
    home: (raw.home ?? []).map(mapLineupPlayer),
    away: (raw.away ?? []).map(mapLineupPlayer),
    status: raw.status as MatchStatus | undefined,
    winnerSide: raw.winnerSide === 1 || raw.winnerSide === 2 ? raw.winnerSide : undefined,
    scoreText: raw.scoreText,
    scoreSets: raw.scoreSets,
    scheduledAt: raw.scheduledAt,
    court: raw.court,
  };
}

function mapTie(raw: ApiTie): TeamTie {
  return {
    id: normalizeUuid(raw.id),
    bracketKey: raw.bracketKey,
    stage: raw.stage,
    roundIndex: raw.roundIndex,
    roundLabel: raw.roundLabel,
    position: raw.position,
    homeTeam: raw.homeTeam ? mapTieTeam(raw.homeTeam) : undefined,
    awayTeam: raw.awayTeam ? mapTieTeam(raw.awayTeam) : undefined,
    status: raw.status as MatchStatus,
    scheduledAt: raw.scheduledAt,
    court: raw.court,
    homePoints: raw.homePoints,
    awayPoints: raw.awayPoints,
    winnerTeamId: raw.winnerTeamId ? normalizeUuid(raw.winnerTeamId) : undefined,
    version: raw.version,
    homeLineupPublished: raw.homeLineupPublished,
    awayLineupPublished: raw.awayLineupPublished,
    lineupHidden: raw.lineupHidden,
    rubbers: (raw.rubbers ?? []).map(mapRubber),
  };
}

export async function listOrganizerTeams(
  tournamentId: string,
): Promise<{ ok: true; teams: Team[] } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ teams: ApiTeam[] } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/teams`,
  );
  if (response.ok) {
    return { ok: true, teams: (data?.teams ?? []).map(mapTeam) };
  }
  return { ok: false, error: data?.message ?? "Не удалось загрузить команды" };
}

export async function createOrganizerTeam(
  tournamentId: string,
  input: { name: string; seed?: number },
): Promise<{ ok: true; team: Team } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTeam & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/teams`,
    { method: "POST", body: JSON.stringify({ name: input.name, seed: input.seed }) },
  );
  if (response.status === 201 && data?.id) {
    return { ok: true, team: mapTeam(data as ApiTeam) };
  }
  return { ok: false, error: data?.message ?? "Не удалось создать команду" };
}

export async function updateOrganizerTeam(
  teamId: string,
  input: { name: string; seed?: number; captainId?: string; status?: "active" | "withdrawn" },
): Promise<{ ok: true; team: Team } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTeam & ApiErrorBody>(
    `/organizer/teams/${encodeURIComponent(teamId)}`,
    { method: "PATCH", body: JSON.stringify(input) },
  );
  if (response.ok && data?.id) {
    return { ok: true, team: mapTeam(data as ApiTeam) };
  }
  return { ok: false, error: data?.message ?? "Не удалось обновить команду" };
}

export async function deleteOrganizerTeam(
  teamId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/teams/${encodeURIComponent(teamId)}`,
    { method: "DELETE" },
  );
  if (response.ok) return { ok: true };
  return { ok: false, error: data?.message ?? "Не удалось удалить команду" };
}

export async function addOrganizerTeamMember(
  teamId: string,
  input: { playerId: string; role?: "main" | "reserve" },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/teams/${encodeURIComponent(teamId)}/members`,
    { method: "POST", body: JSON.stringify({ playerId: input.playerId, role: input.role ?? "main" }) },
  );
  if (response.ok) return { ok: true };
  return { ok: false, error: data?.message ?? "Не удалось добавить игрока" };
}

export async function removeOrganizerTeamMember(
  teamId: string,
  playerId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(playerId)}`,
    { method: "DELETE" },
  );
  if (response.ok) return { ok: true };
  return { ok: false, error: data?.message ?? "Не удалось убрать игрока" };
}

export async function listOrganizerTies(
  tournamentId: string,
): Promise<{ ok: true; format: string; ties: TeamTie[] } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ format: string; ties: ApiTie[] } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/team-ties`,
  );
  if (response.ok) {
    return { ok: true, format: data?.format ?? "", ties: (data?.ties ?? []).map(mapTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось загрузить встречи" };
}

export async function generateOrganizerTies(
  tournamentId: string,
  thirdPlace: boolean,
): Promise<{ ok: true; format: string; ties: TeamTie[] } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ format: string; ties: ApiTie[] } & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/team-ties/generate`,
    { method: "POST", body: JSON.stringify({ third_place: thirdPlace }) },
  );
  if (response.ok) {
    return { ok: true, format: data?.format ?? "", ties: (data?.ties ?? []).map(mapTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось построить сетку" };
}

export async function resetOrganizerTies(
  tournamentId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/team-ties`,
    { method: "DELETE" },
  );
  if (response.ok) return { ok: true };
  return { ok: false, error: data?.message ?? "Не удалось сбросить сетку" };
}

export async function saveTieLineup(
  tieId: string,
  teamId: string,
  rubbers: { position: number; playerId: string; partnerId?: string }[],
): Promise<{ ok: true; tie: TeamTie } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTie & ApiErrorBody>(
    `/organizer/team-ties/${encodeURIComponent(tieId)}/lineup`,
    {
      method: "PUT",
      body: JSON.stringify({
        teamId,
        rubbers: rubbers.map((item) => ({
          position: item.position,
          playerId: item.playerId,
          partnerId: item.partnerId,
        })),
      }),
    },
  );
  if (response.ok && data?.id) {
    return { ok: true, tie: mapTie(data as ApiTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось сохранить расстановку" };
}

export async function publishTieLineup(
  tieId: string,
  teamId: string,
): Promise<{ ok: true; tie: TeamTie } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTie & ApiErrorBody>(
    `/organizer/team-ties/${encodeURIComponent(tieId)}/lineup/publish`,
    { method: "POST", body: JSON.stringify({ teamId }) },
  );
  if (response.ok && data?.id) {
    return { ok: true, tie: mapTie(data as ApiTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось опубликовать расстановку" };
}

export async function unpublishTieLineup(
  tieId: string,
  teamId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/team-ties/${encodeURIComponent(tieId)}/lineup/unpublish`,
    { method: "POST", body: JSON.stringify({ teamId }) },
  );
  if (response.ok) return { ok: true };
  return { ok: false, error: data?.message ?? "Не удалось снять публикацию" };
}

export type TiePairingRubber = {
  position: number;
  homePlayerId: string;
  homePartnerId?: string;
  awayPlayerId: string;
  awayPartnerId?: string;
};

export async function saveTiePairings(
  tieId: string,
  rubbers: TiePairingRubber[],
  publish: boolean,
): Promise<{ ok: true; tie: TeamTie } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTie & ApiErrorBody>(
    `/organizer/team-ties/${encodeURIComponent(tieId)}/pairings`,
    {
      method: "PUT",
      body: JSON.stringify({
        publish,
        rubbers: rubbers.map((item) => ({
          position: item.position,
          homePlayerId: item.homePlayerId,
          homePartnerId: item.homePartnerId,
          awayPlayerId: item.awayPlayerId,
          awayPartnerId: item.awayPartnerId,
        })),
      }),
    },
  );
  if (response.ok && data?.id) {
    return { ok: true, tie: mapTie(data as ApiTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось сохранить пары" };
}

export async function suggestTiePairings(
  tieId: string,
): Promise<{ ok: true; rubbers: TiePairingRubber[] } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<
    {
      rubbers?: Array<{
        position: number;
        homePlayerId: string;
        homePartnerId?: string;
        awayPlayerId: string;
        awayPartnerId?: string;
      }>;
    } & ApiErrorBody
  >(`/organizer/team-ties/${encodeURIComponent(tieId)}/pairings/suggest`, { method: "POST" });
  if (!response.ok) {
    return { ok: false, error: data?.message ?? "Не удалось подобрать пары" };
  }
  const rubbers = (data?.rubbers ?? []).map((item) => ({
    position: item.position,
    homePlayerId: item.homePlayerId,
    homePartnerId: item.homePartnerId || undefined,
    awayPlayerId: item.awayPlayerId,
    awayPartnerId: item.awayPartnerId || undefined,
  }));
  return { ok: true, rubbers };
}

export async function addTieRubber(
  tieId: string,
  kind: "singles" | "doubles",
  label?: string,
): Promise<{ ok: true; tie: TeamTie } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTie & ApiErrorBody>(
    `/organizer/team-ties/${encodeURIComponent(tieId)}/rubbers`,
    {
      method: "POST",
      body: JSON.stringify({ kind, label: label || undefined }),
    },
  );
  if ((response.status === 201 || response.ok) && data?.id) {
    return { ok: true, tie: mapTie(data as ApiTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось добавить мини-матч" };
}

export async function createOrganizerTeamTie(
  tournamentId: string,
  input: { homeTeamId: string; awayTeamId: string; roundLabel?: string },
): Promise<{ ok: true; tie: TeamTie } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTie & ApiErrorBody>(
    `/organizer/tournaments/${encodeURIComponent(tournamentId)}/team-ties`,
    {
      method: "POST",
      body: JSON.stringify({
        homeTeamId: input.homeTeamId,
        awayTeamId: input.awayTeamId,
        roundLabel: input.roundLabel,
      }),
    },
  );
  if (response.ok && data?.id) {
    return { ok: true, tie: mapTie(data as ApiTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось создать встречу" };
}

export async function updateTieSchedule(
  tieId: string,
  input: { scheduledAt?: string; court?: string; version: number },
): Promise<{ ok: true; tie: TeamTie } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiTie & ApiErrorBody>(
    `/organizer/team-ties/${encodeURIComponent(tieId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        scheduled_at: input.scheduledAt,
        court: input.court,
        version: input.version,
      }),
    },
  );
  if (response.ok && data?.id) {
    return { ok: true, tie: mapTie(data as ApiTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось обновить встречу" };
}

export async function getPublicTeams(
  slug: string,
  opts?: { clubSlug?: string },
): Promise<{ ok: true; teams: Team[] } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ teams: ApiTeam[] } & ApiErrorBody>(
    `/tournaments/${encodeURIComponent(slug)}/teams`,
    { clubSlug: opts?.clubSlug },
  );
  if (response.ok) return { ok: true, teams: (data?.teams ?? []).map(mapTeam) };
  return { ok: false, error: data?.message ?? "Не удалось загрузить команды" };
}

export async function getPublicTies(
  slug: string,
  opts?: { clubSlug?: string },
): Promise<{ ok: true; format: string; ties: TeamTie[] } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ format: string; ties: ApiTie[] } & ApiErrorBody>(
    `/tournaments/${encodeURIComponent(slug)}/team-ties`,
    { clubSlug: opts?.clubSlug },
  );
  if (response.ok) {
    return { ok: true, format: data?.format ?? "", ties: (data?.ties ?? []).map(mapTie) };
  }
  return { ok: false, error: data?.message ?? "Не удалось загрузить встречи" };
}

export { ApiError };
