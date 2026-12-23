import type { Metadata } from "next";
import { ScrollText } from "lucide-react";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import {
  auditActionLabel,
  fetchOrganizerAuditLogs,
  type OrganizerAuditItem,
  type OrganizerAuditLogs,
} from "@/lib/api/organizer-audit";
import { ApiError } from "@/lib/api/client";
import { CLUB } from "@/lib/domain";
import { requireCapabilitySession } from "@/lib/organizer-access";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Журнал действий",
  description: `Журнал действий организаторов на платформе ${CLUB.productName}.`,
};

const MONTHS_SHORT = [
  "янв", "фев", "мар", "апр", "май", "июн",
  "июл", "авг", "сен", "окт", "ноя", "дек",
];

function formatMoscowDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const monthIdx = Number(get("month")) - 1;
  const month = MONTHS_SHORT[monthIdx] ?? get("month");
  return `${get("day")} ${month} ${get("year")}, ${get("hour")}:${get("minute")}`;
}

function actorLabel(item: OrganizerAuditItem): string {
  if (item.actorName?.trim()) return item.actorName.trim();
  if (item.actorEmail?.trim()) return item.actorEmail.trim();
  return "Неизвестный автор";
}

function entityHint(item: OrganizerAuditItem): string {
  const parts = [item.entity];
  if (item.entityId) parts.push(item.entityId.slice(0, 8));
  return parts.join(" · ");
}

export default async function OrganizerAuditPage() {
  await requireCapabilitySession("audit");

  let logs: OrganizerAuditLogs | null = null;
  let loadError: string | null = null;
  try {
    logs = await fetchOrganizerAuditLogs({ limit: 100 });
  } catch (error) {
    if (error instanceof ApiError) {
      loadError = error.message;
    } else {
      loadError = "Не удалось загрузить журнал";
    }
  }

  const clubLabel = logs?.clubName || logs?.clubSlug || CLUB.productName;

  return (
    <>
      <OrganizerHeader
        eyebrow={`Владелец · ${clubLabel}`}
        title="Журнал действий"
        description="Действия организаторов турниров в этом клубе: сетки, матчи, игроки и заявки. Собственные действия владельца не показываются."
      />

      <div className="space-y-7 px-4 py-7 md:px-8 lg:px-10">
        {loadError || !logs ? (
          <Panel title="Данные недоступны">
            <p className={cn("py-4 text-[0.78rem]", loadError ? "text-negative" : "text-ink-muted")}>
              {loadError ?? "Нет данных."}
            </p>
          </Panel>
        ) : (
          <Panel
            title="Записи"
            description={
              logs.total === 0
                ? "Пока нет действий организаторов в этом клубе."
                : `Всего записей: ${logs.total}. Показаны последние ${logs.items.length}.`
            }
            flush
          >
            {logs.items.length === 0 ? (
              <div className="flex items-start gap-3 py-6 text-[0.78rem] text-ink-muted">
                <ScrollText className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>Когда организатор изменит турнир, сетку, счёт или игрока, запись появится здесь.</p>
              </div>
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="data-table min-w-[640px]">
                    <thead>
                      <tr>
                        <th>Когда</th>
                        <th>Кто</th>
                        <th>Действие</th>
                        <th>Объект</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.items.map((item) => (
                        <tr key={item.id}>
                          <td className="whitespace-nowrap text-[0.72rem] text-ink-muted">
                            {item.createdAt ? formatMoscowDateTime(item.createdAt) : "—"}
                          </td>
                          <td className="text-[0.78rem] text-ink">
                            <span className="block">{actorLabel(item)}</span>
                            {item.actorEmail && item.actorName ? (
                              <span className="mt-0.5 block text-[0.62rem] uppercase tracking-[0.08em] text-ink-muted">
                                {item.actorEmail}
                              </span>
                            ) : null}
                          </td>
                          <td className="text-[0.78rem] text-ink">{auditActionLabel(item.action)}</td>
                          <td className="text-[0.68rem] uppercase tracking-[0.06em] text-ink-muted">
                            {entityHint(item)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <ul className="divide-y divide-divider md:hidden">
                  {logs.items.map((item) => (
                    <li key={item.id} className="py-3.5">
                      <p className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-faint">
                        {item.createdAt ? formatMoscowDateTime(item.createdAt) : "—"}
                      </p>
                      <p className="mt-1.5 text-[0.9rem] font-medium text-ink">
                        {auditActionLabel(item.action)}
                      </p>
                      <p className="mt-1 text-[0.78rem] text-ink-soft">{actorLabel(item)}</p>
                      {item.actorEmail && item.actorName ? (
                        <p className="mt-0.5 text-[0.62rem] uppercase tracking-[0.08em] text-ink-muted">
                          {item.actorEmail}
                        </p>
                      ) : null}
                      <p className="mt-2 text-[0.68rem] uppercase tracking-[0.06em] text-ink-muted">
                        {entityHint(item)}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
