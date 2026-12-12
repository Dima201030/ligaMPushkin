import type { Surface } from "@/lib/types";
import { normalizeUuid } from "@/lib/uuid";
import { ApiError, apiRequest, type ApiErrorBody } from "./client";

export interface ClubCourt {
  id: string;
  name: string;
  surface: Surface;
  sortOrder: number;
}

interface ApiCourt {
  id: string;
  name: string;
  surface: string;
  sort_order: number;
}

function mapCourt(raw: ApiCourt): ClubCourt {
  return {
    id: normalizeUuid(raw.id),
    name: raw.name,
    surface: raw.surface as Surface,
    sortOrder: raw.sort_order,
  };
}

async function serverCookieHeader(): Promise<string | undefined> {
  if (typeof window !== "undefined") return undefined;
  try {
    const { cookies } = await import("next/headers");
    const jar = await cookies();
    const header = jar.getAll().map((item) => `${item.name}=${item.value}`).join("; ");
    return header || undefined;
  } catch {
    return undefined;
  }
}

export async function fetchOrganizerCourts(opts?: { clubSlug?: string }): Promise<ClubCourt[]> {
  const cookieHeader = await serverCookieHeader();
  const { response, data } = await apiRequest<{ courts: ApiCourt[] } & ApiErrorBody>(
    "/organizer/courts",
    {
      absolute: typeof window === "undefined",
      clubSlug: opts?.clubSlug,
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
    },
  );
  if (!response.ok) {
    throw new ApiError(response.status, data?.code, data?.message || "Не удалось загрузить корты");
  }
  return (data?.courts ?? []).map(mapCourt);
}

export async function fetchPublicClubCourts(
  slug: string,
  opts?: { cookie?: string; absolute?: boolean },
): Promise<ClubCourt[]> {
  const { response, data } = await apiRequest<{ courts: ApiCourt[] } & ApiErrorBody>(
    `/clubs/${encodeURIComponent(slug)}/courts`,
    {
      absolute: opts?.absolute ?? typeof window === "undefined",
      headers: opts?.cookie ? { Cookie: opts.cookie } : undefined,
    },
  );
  if (response.status === 404) return [];
  if (!response.ok) {
    throw new ApiError(response.status, data?.code, data?.message || "Не удалось загрузить корты");
  }
  return (data?.courts ?? []).map(mapCourt);
}

export async function createOrganizerCourt(input: {
  name: string;
  surface: Surface;
  sortOrder?: number;
  clubSlug?: string;
}): Promise<{ ok: true; court: ClubCourt } | { ok: false; error: string; code?: string }> {
  const body: Record<string, unknown> = {
    name: input.name,
    surface: input.surface,
  };
  if (input.sortOrder !== undefined) body.sort_order = input.sortOrder;

  const { response, data } = await apiRequest<{ court: ApiCourt } & ApiErrorBody>("/organizer/courts", {
    method: "POST",
    clubSlug: input.clubSlug,
    body: JSON.stringify(body),
  });
  if (response.status === 201 && data?.court) {
    return { ok: true, court: mapCourt(data.court) };
  }
  return {
    ok: false,
    error: data?.message ?? "Не удалось создать корт",
    code: data?.code,
  };
}

export async function updateOrganizerCourt(input: {
  id: string;
  name?: string;
  surface?: Surface;
  sortOrder?: number;
  clubSlug?: string;
}): Promise<{ ok: true; court: ClubCourt } | { ok: false; error: string; code?: string }> {
  const body: Record<string, unknown> = {};
  if (input.name !== undefined) body.name = input.name;
  if (input.surface !== undefined) body.surface = input.surface;
  if (input.sortOrder !== undefined) body.sort_order = input.sortOrder;

  const { response, data } = await apiRequest<{ court: ApiCourt } & ApiErrorBody>(
    `/organizer/courts/${encodeURIComponent(input.id)}`,
    {
      method: "PATCH",
      clubSlug: input.clubSlug,
      body: JSON.stringify(body),
    },
  );
  if (response.ok && data?.court) {
    return { ok: true, court: mapCourt(data.court) };
  }
  return {
    ok: false,
    error: data?.message ?? "Не удалось сохранить корт",
    code: data?.code,
  };
}

export async function deleteOrganizerCourt(input: {
  id: string;
  clubSlug?: string;
}): Promise<{ ok: true } | { ok: false; error: string; code?: string }> {
  const { response, data } = await apiRequest<{ ok?: boolean } & ApiErrorBody>(
    `/organizer/courts/${encodeURIComponent(input.id)}`,
    {
      method: "DELETE",
      clubSlug: input.clubSlug,
    },
  );
  if (response.ok) return { ok: true };
  return {
    ok: false,
    error: data?.message ?? "Не удалось удалить корт",
    code: data?.code,
  };
}
