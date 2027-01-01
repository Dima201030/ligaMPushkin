import { apiRequest, parseJson, type ApiErrorBody } from "./client";

export type AdminSwitchTab = {
  key: string;
  label: string;
  enabled: boolean;
};

export type AdminSwitchItem = {
  kind: string;
  key: string;
  label: string;
  enabled: boolean;
};

export type SwitchState = {
  disabledTabs: string[];
  disabled: { kind: string; key: string }[];
};

async function serverCookieHeader(): Promise<string | undefined> {
  if (typeof window !== "undefined") return undefined;
  try {
    const { cookies } = await import("next/headers");
    const jar = await cookies();
    const cookie = jar.getAll().map((item) => `${item.name}=${item.value}`).join("; ");
    return cookie || undefined;
  } catch {
    return undefined;
  }
}

export async function fetchSwitchState(): Promise<SwitchState> {
  const cookieHeader = await serverCookieHeader();
  const { response, data } = await apiRequest<
    { disabled_tabs?: string[]; disabled?: { kind: string; key: string }[] } & ApiErrorBody
  >("/switches/state", {
    absolute: typeof window === "undefined",
    cache: "no-store",
    headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
  });
  if (!response.ok) {
    return { disabledTabs: [], disabled: [] };
  }
  return {
    disabledTabs: Array.isArray(data?.disabled_tabs) ? data.disabled_tabs : [],
    disabled: Array.isArray(data?.disabled) ? data.disabled : [],
  };
}

export async function fetchAdminSwitches(): Promise<{ tabs: AdminSwitchTab[]; disabled: AdminSwitchItem[] }> {
  const cookieHeader = await serverCookieHeader();
  const { response, data } = await apiRequest<{ tabs?: AdminSwitchTab[]; disabled?: AdminSwitchItem[] } & ApiErrorBody>(
    "/organizer/switches",
    {
      absolute: typeof window === "undefined",
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
    },
  );
  if (!response.ok) {
    throw new Error(data?.message || "Не удалось загрузить выключатели");
  }
  return {
    tabs: Array.isArray(data?.tabs) ? data.tabs : [],
    disabled: Array.isArray(data?.disabled) ? data.disabled : [],
  };
}

export async function saveAdminSwitch(input: {
  kind: string;
  key: string;
  enabled: boolean;
  label?: string;
}): Promise<void> {
  const { response, data } = await apiRequest<ApiErrorBody>("/organizer/switches", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    const body = data ?? (await parseJson<ApiErrorBody>(response));
    throw new Error(body?.message || "Не удалось сохранить выключатель");
  }
}
