import { ApiError, apiRequest, type ApiErrorBody } from "./client";

export interface OrganizerAuditItem {
  id: number;
  action: string;
  entity: string;
  entityId: string;
  actorId?: string;
  actorEmail?: string;
  actorName?: string;
  createdAt: string;
  diff?: unknown;
  ip?: string;
}

export interface OrganizerAuditLogs {
  clubId: string;
  clubSlug: string;
  clubName: string;
  total: number;
  limit: number;
  offset: number;
  items: OrganizerAuditItem[];
}

interface ApiAuditItem {
  id: number;
  action: string;
  entity: string;
  entity_id?: string;
  actor_id?: string;
  actor_email?: string;
  actor_name?: string;
  created_at: string;
  diff?: unknown;
  ip?: string;
}

interface ApiAuditLogs {
  club_id: string;
  club_slug: string;
  club_name: string;
  total: number;
  limit: number;
  offset: number;
  items?: ApiAuditItem[];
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

function mapItem(raw: ApiAuditItem): OrganizerAuditItem {
  return {
    id: raw.id,
    action: raw.action,
    entity: raw.entity,
    entityId: raw.entity_id ?? "",
    actorId: raw.actor_id,
    actorEmail: raw.actor_email,
    actorName: raw.actor_name,
    createdAt: raw.created_at,
    diff: raw.diff,
    ip: raw.ip,
  };
}

export async function fetchOrganizerAuditLogs(opts?: {
  clubSlug?: string;
  limit?: number;
  offset?: number;
}): Promise<OrganizerAuditLogs> {
  const cookieHeader = await serverCookieHeader();
  const limit = opts?.limit ?? 50;
  const offset = opts?.offset ?? 0;
  const qs = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  const { response, data } = await apiRequest<ApiAuditLogs & ApiErrorBody>(
    `/organizer/audit-logs?${qs.toString()}`,
    {
      absolute: typeof window === "undefined",
      clubSlug: opts?.clubSlug,
      headers: cookieHeader ? { Cookie: cookieHeader } : undefined,
    },
  );
  if (!response.ok || !data) {
    throw new ApiError(
      response.status,
      data?.code,
      data?.message || "Не удалось загрузить журнал",
    );
  }
  return {
    clubId: data.club_id,
    clubSlug: data.club_slug,
    clubName: data.club_name,
    total: data.total,
    limit: data.limit,
    offset: data.offset,
    items: (data.items ?? []).map(mapItem),
  };
}

/** Human-readable Russian labels for known audit actions. */
export const AUDIT_ACTION_LABEL: Record<string, string> = {
  "tournament.create": "Создание турнира",
  "tournament.update": "Изменение турнира",
  "tournament.visibility": "Видимость турнира",
  "tournament.delete": "Удаление турнира",
  "tournament.places": "Места турнира",
  "bracket.generate": "Генерация сетки",
  "bracket.publish": "Публикация сетки",
  "bracket.swap": "Перестановка в сетке",
  "bracket.playoff_pick": "Выбор игрока в плей-офф",
  "bracket.reassign_groups": "Пересборка групп",
  "match.score": "Счёт матча",
  "match.walkover": "Техническая победа",
  "match.retire": "Сход с матча",
  "match.disqualify": "Дисквалификация",
  "match.cancel": "Отмена матча",
  "match.schedule": "Расписание матча",
  "application.approve": "Одобрение заявки",
  "application.reject": "Отклонение заявки",
  "player.placeholder_create": "Создание заготовки",
  "player.placeholder_merge": "Слияние заготовки",
  "identity.link": "Связь внешнего аккаунта",
  "identity.link_organizer": "Связь аккаунта организатором",
  "identity.conflict_enqueue": "Конфликт слияния в очередь",
  "identity.conflict_link": "Слияние из очереди",
  "identity.conflict_dismiss": "Отклонение конфликта слияния",
  "player.update": "Изменение игрока",
  "player.verify": "Подтверждение профиля",
  "player.delete": "Удаление игрока",
  "registration.add": "Добавление в турнир",
  "registration.status": "Статус заявки на турнир",
  "membership.role_assign": "Назначение роли",
  "membership.role_update": "Изменение роли",
  "membership.delete": "Удаление участника",
  "rating.manual": "Ручная корректировка рейтинга",
  "rating.apply_tournament": "Начисление очков турнира",
  "rating.snapshot": "Пересчёт рейтинга",
  "news.create": "Создание новости",
  "news.update": "Изменение новости",
  "event.create": "Создание события",
  "event.update": "Изменение события",
  "page.upsert": "Сохранение страницы",
  "club.update": "Изменение клуба",
  "court.create": "Создание корта",
  "court.update": "Изменение корта",
  "court.delete": "Удаление корта",
  "user.capabilities_update": "Изменение прав",
  "registration.remove": "Снятие с турнира",
  "registration.pair": "Пара в заявке",
  "tournament.reset.bracket": "Сброс сетки",
  "tournament.reset.matches": "Сброс матчей",
  "tournament.reset.play": "Сброс проведения",
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABEL[action] ?? action;
}
