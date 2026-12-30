import { ApiError, apiRequest, type ApiErrorBody } from "./client";

export async function applyManualRating(input: {
  playerId: string;
  pointsDelta: number;
  ratingDelta?: number;
  reason: string;
  discipline?: string;
  season?: number;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>("/organizer/ratings/manual", {
    method: "POST",
    body: JSON.stringify({
      player_id: input.playerId,
      points_delta: input.pointsDelta,
      rating_delta: input.ratingDelta ?? 0,
      reason: input.reason,
      discipline: input.discipline ?? "overall",
      season: input.season,
    }),
  });
  if (response.ok) return { ok: true };
  return { ok: false, error: data?.message ?? "Не удалось скорректировать рейтинг" };
}

export async function snapshotRatings(season?: number): Promise<{ ok: true; players: number } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{ players: number } & ApiErrorBody>("/organizer/ratings/snapshot", {
    method: "POST",
    body: JSON.stringify({ season }),
  });
  if (response.ok) return { ok: true, players: data?.players ?? 0 };
  return { ok: false, error: (data as ApiErrorBody | undefined)?.message ?? "Не удалось пересчитать рейтинг" };
}

export async function updateOrganizerPlayer(
  id: string,
  input: {
    firstName?: string;
    lastName?: string;
    level?: string;
    city?: string;
    bio?: string;
    playerStatus?: string;
    birthDate?: string;
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const body: Record<string, string> = {};
  if (input.firstName !== undefined) body.first_name = input.firstName;
  if (input.lastName !== undefined) body.last_name = input.lastName;
  if (input.level !== undefined) body.level = input.level;
  if (input.city !== undefined) body.city = input.city;
  if (input.bio !== undefined) body.bio = input.bio;
  if (input.playerStatus !== undefined) body.player_status = input.playerStatus;
  if (input.birthDate !== undefined) body.birth_date = input.birthDate;

  const { response, data } = await apiRequest<ApiErrorBody>(`/organizer/players/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  if (response.ok) return { ok: true };
  return { ok: false, error: data?.message ?? "Не удалось обновить игрока" };
}

export interface OrganizerPlayerRow {
  id: string;
  slug: string;
  first_name: string;
  last_name: string;
  level: string;
  city: string;
  bio: string;
  favorite_club?: string;
  playing_style?: string;
  status: string;
  birth_date?: string | null;
  verification_status?: string;
  rating: number;
  points: number;
  wins: number;
  losses: number;
  member_since?: string;
  email?: string;
  phone?: string | null;
  user_status?: string;
  role?: string;
  is_placeholder?: boolean;
}

const ORGANIZER_PLAYERS_PAGE_SIZE = 500;
const ORGANIZER_PLAYERS_MAX_PAGES = 40;

/**
 * The API returns at most 500 organizer players per request. Page through all
 * of them so the players workspace and pickers never silently drop people.
 */
export async function fetchOrganizerPlayersList(opts?: { cookie?: string }) {
  const all: OrganizerPlayerRow[] = [];
  for (let page = 0; page < ORGANIZER_PLAYERS_MAX_PAGES; page++) {
    const offset = page * ORGANIZER_PLAYERS_PAGE_SIZE;
    const { response, data } = await apiRequest<{ players: OrganizerPlayerRow[] }>(
      `/organizer/players?limit=${ORGANIZER_PLAYERS_PAGE_SIZE}&offset=${offset}`,
      {
        // Server: hit Go API directly. Browser: same-origin /basePath/api via nginx
        // (absolute 127.0.0.1:3020 is unreachable from the client → «Не удалось загрузить»).
        absolute: typeof window === "undefined",
        headers: opts?.cookie ? { Cookie: opts.cookie } : undefined,
      },
    );
    if (!response.ok) {
      throw new ApiError(response.status, undefined, "Не удалось загрузить игроков");
    }
    const rows = data?.players ?? [];
    all.push(...rows);
    if (rows.length < ORGANIZER_PLAYERS_PAGE_SIZE) break;
  }
  return all;
}

export async function confirmPlayerVerification(
  id: string,
  input: {
    firstName: string;
    lastName: string;
    birthDate: string;
    level?: string;
    phone?: string;
    status: "approved" | "rejected";
    note?: string;
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const { response, data } = await apiRequest<ApiErrorBody>(
      `/organizer/players/${encodeURIComponent(id)}/verify`,
      {
        method: "POST",
        body: JSON.stringify({
          first_name: input.firstName,
          last_name: input.lastName,
          birth_date: input.birthDate,
          level: input.level,
          phone: input.phone,
          status: input.status,
          note: input.note,
        }),
      },
    );
    if (response.ok) return { ok: true };
    return { ok: false, error: data?.message ?? "Не удалось подтвердить профиль" };
  } catch {
    return {
      ok: false,
      error: "Не удалось связаться с сервером. Проверьте соединение и попробуйте снова.",
    };
  }
}
