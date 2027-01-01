"use client";

import { useMemo, useState } from "react";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { useSwitchLive } from "./OwnerSwitchProvider";
import { auditActionLabel, type OrganizerAuditItem } from "@/lib/api/organizer-audit";

function typeOf(action: string) {
  if (action.startsWith("application.") || action.startsWith("player.") || action.startsWith("identity.")) return "apps";
  if (action.startsWith("tournament.") || action.startsWith("registration.")) return "tours";
  if (action.startsWith("bracket.")) return "draw";
  if (action.startsWith("match.")) return "score";
  if (action.startsWith("rating.")) return "rating";
  if (action.startsWith("user.") || action.startsWith("membership.") || action.startsWith("club.")) return "access";
  return "all";
}

function dayKey(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function timeKey(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function actorLabel(item: OrganizerAuditItem) {
  return item.actorName?.trim() || item.actorEmail?.trim() || "Неизвестный автор";
}

const FILTERS = [
  { id: "all", label: "Всё" },
  { id: "apps", label: "Заявки" },
  { id: "tours", label: "Турниры" },
  { id: "draw", label: "Сетка" },
  { id: "score", label: "Счёт" },
  { id: "rating", label: "Рейтинг" },
  { id: "access", label: "Доступ" },
] as const;

export function AuditBoard({ items, total }: { items: OrganizerAuditItem[]; total: number }) {
  const [type, setType] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [query, setQuery] = useState("");
  const live = useSwitchLive();

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase().replace(/ё/g, "е");
    return items.filter((item) => {
      if (live.isHidden("audit", String(item.id))) return false;
      const kind = typeOf(item.action);
      const hay = `${auditActionLabel(item.action)} ${item.entity} ${actorLabel(item)} ${item.actorEmail ?? ""}`
        .toLowerCase()
        .replace(/ё/g, "е");
      return (type === "all" || kind === type) && (!needle || hay.includes(needle));
    });
  }, [items, query, type, live]);

  const days = useMemo(() => {
    const map = new Map<string, OrganizerAuditItem[]>();
    for (const item of filtered) {
      const key = dayKey(item.createdAt);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()];
  }, [filtered]);

  function exportCsv() {
    const rows = [["Когда", "Тип", "Событие", "Объект", "Кто"]];
    for (const item of filtered) {
      rows.push([
        item.createdAt,
        typeOf(item.action),
        auditActionLabel(item.action),
        item.entity,
        actorLabel(item),
      ]);
    }
    const csv = "\uFEFF" + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "otla-journal.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="pnl jnl">
      <div className="pnl-head">
        <div>
          <div className="pnl-eyebrow">Лента</div>
          <h2 className="pnl-title">Что менялось в кабинете</h2>
          <p className="pnl-sub">Фильтруйте по типу события или ищите по имени, турниру и действию</p>
        </div>
        <span className="rating-count">
          Показано <b>{filtered.length}</b> из {total}
        </span>
      </div>
      <div className="pfilter jnl-filter">
        <div className="pfilter-cats" role="tablist" aria-label="Тип события">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={type === item.id ? "is-active" : ""}
              onClick={() => setType(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className="psearch">
          <span className="sr-only">Поиск по журналу</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Игрок, турнир, действие" />
        </label>
      </div>
      <div className="ahead-actions" style={{ padding: "0 22px 12px" }}>
        <button type="button" className="abtn abtn--sm" onClick={exportCsv}>
          Экспорт журнала
        </button>
      </div>
      <div className="jr-days">
        {days.length === 0 ? (
          <p className="org-empty">По этому фильтру записей нет.</p>
        ) : (
          days.map(([day, rows]) => (
            <div className="jr-day" key={day}>
              <div className="jr-dayhead">
                <h3>{day}</h3>
                <span>{rows.length}</span>
              </div>
              {rows.map((item) => (
                <article className="jr-row" data-jtype={typeOf(item.action)} key={item.id}>
                  <time className="jr-time">{timeKey(item.createdAt)}</time>
                  <span className="jr-rail">
                    <i />
                  </span>
                  <div className="jr-main">
                    <div className="jr-top">
                      <span className="jr-type">{typeOf(item.action)}</span>
                      <b>{auditActionLabel(item.action)}</b>
                    </div>
                    <p>
                      {item.entity}
                      {item.entityId ? ` · ${item.entityId.slice(0, 8)}` : ""}
                    </p>
                    <span className="jr-who">{actorLabel(item)}</span>
                  </div>
                  <OwnerElementSwitch kind="audit" itemKey={String(item.id)} label={auditActionLabel(item.action)} />
                </article>
              ))}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
