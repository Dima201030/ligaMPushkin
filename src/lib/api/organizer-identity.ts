import { apiRequest, type ApiErrorBody } from "./client";

export type IdentityConflictStatus = "open" | "linked" | "dismissed";
export type IdentityConflictReason =
  | "fio_mismatch"
  | "phone_hint"
  | "ambiguous_email"
  | "manual";

export interface IdentityLink {
  id: string;
  userId: string;
  provider: string;
  providerUid: string;
  emailAtLink?: string;
  linkedAt: string;
}

export interface IdentityMergeConflict {
  id: string;
  status: IdentityConflictStatus;
  reason: IdentityConflictReason;
  email?: string;
  provider: string;
  providerUid: string;
  proposedFirstName: string;
  proposedLastName: string;
  proposedPhone?: string;
  candidateUserId?: string;
  note: string;
  createdBy?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  resolutionNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface IdentityPhoneHintCandidate {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  slug: string;
  level: string;
  phone?: string | null;
  userStatus: string;
  isPlaceholder: boolean;
  matchBy: string;
}

export interface IdentityByEmailResult {
  email: string;
  status: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    status: string;
  } | null;
  links: IdentityLink[];
}

function mapLink(row: {
  id: string;
  user_id: string;
  provider: string;
  provider_uid: string;
  email_at_link?: string | null;
  linked_at: string;
}): IdentityLink {
  return {
    id: row.id,
    userId: row.user_id,
    provider: row.provider,
    providerUid: row.provider_uid,
    emailAtLink: row.email_at_link ?? undefined,
    linkedAt: row.linked_at,
  };
}

function mapConflict(row: {
  id: string;
  status: string;
  reason: string;
  email?: string | null;
  provider: string;
  provider_uid: string;
  proposed_first_name: string;
  proposed_last_name: string;
  proposed_phone?: string | null;
  candidate_user_id?: string | null;
  note: string;
  created_by?: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  resolution_note: string;
  created_at: string;
  updated_at: string;
}): IdentityMergeConflict {
  return {
    id: row.id,
    status: row.status as IdentityConflictStatus,
    reason: row.reason as IdentityConflictReason,
    email: row.email ?? undefined,
    provider: row.provider,
    providerUid: row.provider_uid,
    proposedFirstName: row.proposed_first_name,
    proposedLastName: row.proposed_last_name,
    proposedPhone: row.proposed_phone ?? undefined,
    candidateUserId: row.candidate_user_id ?? undefined,
    note: row.note,
    createdBy: row.created_by ?? undefined,
    resolvedBy: row.resolved_by ?? undefined,
    resolvedAt: row.resolved_at ?? undefined,
    resolutionNote: row.resolution_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function identityConflictReasonLabel(reason: IdentityConflictReason): string {
  switch (reason) {
    case "fio_mismatch":
      return "Конфликт ФИО";
    case "phone_hint":
      return "Подсказка по телефону";
    case "ambiguous_email":
      return "Неоднозначный email";
    case "manual":
      return "Вручную";
    default:
      return reason;
  }
}

export function identityConflictStatusLabel(status: IdentityConflictStatus): string {
  switch (status) {
    case "open":
      return "Открыт";
    case "linked":
      return "Связан";
    case "dismissed":
      return "Отклонён";
    default:
      return status;
  }
}

export async function lookupIdentityByEmail(
  email: string,
): Promise<{ ok: true; result: IdentityByEmailResult } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{
    email: string;
    status: string;
    user?: {
      id: string;
      first_name: string;
      last_name: string;
      email: string;
      status: string;
    } | null;
    links?: Array<{
      id: string;
      user_id: string;
      provider: string;
      provider_uid: string;
      email_at_link?: string | null;
      linked_at: string;
    }>;
  } & ApiErrorBody>("/organizer/identity/by-email", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  if (!response.ok) {
    return { ok: false, error: data?.message ?? "Не удалось найти аккаунт" };
  }
  const user = data?.user
    ? {
        id: data.user.id,
        firstName: data.user.first_name,
        lastName: data.user.last_name,
        email: data.user.email,
        status: data.user.status,
      }
    : null;
  return {
    ok: true,
    result: {
      email: data?.email ?? email,
      status: data?.status ?? "unknown",
      user,
      links: (data?.links ?? []).map(mapLink),
    },
  };
}

export async function linkIdentityByEmail(input: {
  providerUid: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  force?: boolean;
  note?: string;
}): Promise<
  | { ok: true; link: IdentityLink; created: boolean }
  | { ok: false; error: string; conflict?: IdentityMergeConflict; code?: string }
> {
  const { response, data } = await apiRequest<{
    link?: {
      id: string;
      user_id: string;
      provider: string;
      provider_uid: string;
      email_at_link?: string | null;
      linked_at: string;
    };
    created?: boolean;
    code?: string;
    message?: string;
    conflict?: Parameters<typeof mapConflict>[0];
  } & ApiErrorBody>("/organizer/identity/link", {
    method: "POST",
    body: JSON.stringify({
      provider: "firebase",
      provider_uid: input.providerUid,
      email: input.email,
      first_name: input.firstName || undefined,
      last_name: input.lastName || undefined,
      phone: input.phone || undefined,
      force: input.force ?? false,
      note: input.note || undefined,
    }),
  });
  if (response.status === 409 && data?.code === "fio_mismatch" && data.conflict) {
    return {
      ok: false,
      error: data.message ?? "Конфликт ФИО — в очереди",
      code: "fio_mismatch",
      conflict: mapConflict(data.conflict),
    };
  }
  if (!response.ok || !data?.link) {
    return { ok: false, error: data?.message ?? "Не удалось связать аккаунты" };
  }
  return { ok: true, link: mapLink(data.link), created: Boolean(data.created) };
}

export async function listIdentityConflicts(
  status: IdentityConflictStatus | "" = "open",
): Promise<IdentityMergeConflict[]> {
  const q = status ? `?status=${encodeURIComponent(status)}` : "";
  const { response, data } = await apiRequest<{
    conflicts?: Array<Parameters<typeof mapConflict>[0]>;
  }>(`/organizer/identity/conflicts${q}`);
  if (!response.ok) return [];
  return (data?.conflicts ?? []).map(mapConflict);
}

export async function enqueueIdentityConflict(input: {
  reason: IdentityConflictReason;
  providerUid: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  candidateUserId?: string;
  note?: string;
}): Promise<{ ok: true; conflict: IdentityMergeConflict; created: boolean } | { ok: false; error: string }> {
  const { response, data } = await apiRequest<{
    conflict?: Parameters<typeof mapConflict>[0];
    created?: boolean;
  } & ApiErrorBody>("/organizer/identity/conflicts", {
    method: "POST",
    body: JSON.stringify({
      reason: input.reason,
      provider: "firebase",
      provider_uid: input.providerUid,
      email: input.email || undefined,
      first_name: input.firstName || undefined,
      last_name: input.lastName || undefined,
      phone: input.phone || undefined,
      candidate_user_id: input.candidateUserId || undefined,
      note: input.note || undefined,
    }),
  });
  if (!response.ok || !data?.conflict) {
    return { ok: false, error: data?.message ?? "Не удалось добавить в очередь" };
  }
  return { ok: true, conflict: mapConflict(data.conflict), created: Boolean(data.created) };
}

export async function resolveIdentityConflict(
  id: string,
  input: { action: "link" | "dismiss"; userId?: string; note?: string },
): Promise<
  | { ok: true; conflict: IdentityMergeConflict; link?: IdentityLink }
  | { ok: false; error: string }
> {
  const { response, data } = await apiRequest<{
    conflict?: Parameters<typeof mapConflict>[0];
    link?: {
      id: string;
      user_id: string;
      provider: string;
      provider_uid: string;
      email_at_link?: string | null;
      linked_at: string;
    };
  } & ApiErrorBody>(`/organizer/identity/conflicts/${encodeURIComponent(id)}/resolve`, {
    method: "POST",
    body: JSON.stringify({
      action: input.action,
      user_id: input.userId || undefined,
      note: input.note || undefined,
    }),
  });
  if (!response.ok || !data?.conflict) {
    return { ok: false, error: data?.message ?? "Не удалось закрыть конфликт" };
  }
  return {
    ok: true,
    conflict: mapConflict(data.conflict),
    link: data.link ? mapLink(data.link) : undefined,
  };
}

export async function lookupIdentityPhoneHint(
  phone: string,
): Promise<
  | { ok: true; phoneKey: string; candidates: IdentityPhoneHintCandidate[] }
  | { ok: false; error: string }
> {
  const { response, data } = await apiRequest<{
    phone_key: string;
    hint_only?: boolean;
    candidates?: Array<{
      id: string;
      email: string;
      first_name: string;
      last_name: string;
      slug: string;
      level: string;
      phone?: string | null;
      user_status: string;
      is_placeholder: boolean;
      match_by: string;
    }>;
  } & ApiErrorBody>("/organizer/identity/phone-hint", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
  if (!response.ok) {
    return { ok: false, error: data?.message ?? "Не удалось найти подсказки" };
  }
  return {
    ok: true,
    phoneKey: data?.phone_key ?? "",
    candidates: (data?.candidates ?? []).map((row) => ({
      id: row.id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      slug: row.slug,
      level: row.level,
      phone: row.phone,
      userStatus: row.user_status,
      isPlaceholder: row.is_placeholder,
      matchBy: row.match_by,
    })),
  };
}
