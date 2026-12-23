import { apiRequest, type ApiErrorBody } from "./client";

export type CapabilityItem = { id: string; label: string };

export async function fetchPlayerCapabilities(playerId: string): Promise<{
  capabilities: string[];
  catalog: CapabilityItem[];
}> {
  const { response, data } = await apiRequest<{
    capabilities?: string[];
    catalog?: CapabilityItem[];
  } & ApiErrorBody>(`/organizer/players/${playerId}/capabilities`);
  if (!response.ok) {
    throw new Error(data?.message ?? "Не удалось загрузить права");
  }
  return {
    capabilities: data?.capabilities ?? [],
    catalog: data?.catalog ?? [],
  };
}

export async function savePlayerCapabilities(
  playerId: string,
  capabilities: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<ApiErrorBody>(
    `/organizer/players/${playerId}/capabilities`,
    {
      method: "PUT",
      body: JSON.stringify({ capabilities }),
    },
  );
  if (!response.ok) {
    return { ok: false, error: data?.message ?? "Не удалось сохранить права" };
  }
  return { ok: true };
}
