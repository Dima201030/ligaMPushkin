"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Tournament } from "@/lib/types";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";
import { formatTournamentCreatorLabel, tournamentOccupiedCount } from "@/lib/api/tournaments";
import {
  CATEGORIES,
  FORMAT_LABEL,
  STATUS_BY_VALUE,
  TYPE_BY_VALUE,
  tournamentCollectedFees,
} from "@/lib/domain";
import { formatDateShort, formatMoney } from "@/lib/utils";
import { TournamentRowActions } from "./TournamentRowActions";
import { TournamentLivePhoto } from "@/components/TournamentLivePhoto";

type Filter = "all" | "live" | "registration" | "upcoming" | "completed" | "draft" | "hidden";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "live", label: "Идут" },
  { value: "registration", label: "Набор" },
  { value: "upcoming", label: "Скоро" },
  { value: "completed", label: "Завершены" },
  { value: "draft", label: "Черновики" },
  { value: "hidden", label: "Скрытые" },
];

function matchesFilter(tournament: Tournament, filter: Filter) {
  switch (filter) {
    case "live":
      return tournament.status === "live";
    case "registration":
      return tournament.status === "registration_open" || tournament.status === "registration_soon";
    case "upcoming":
      return tournament.status === "scheduled" || tournament.status === "registration_closed";
    case "completed":
      return tournament.status === "completed";
    case "draft":
      return tournament.status === "draft";
    case "hidden":
      return Boolean(tournament.isHidden);
    default:
      return true;
  }
}

function pillClass(status: Tournament["status"]) {
  if (status === "live") return "pill pill--live";
  if (status === "registration_open" || status === "registration_soon") return "pill pill--open";
  if (status === "draft") return "pill pill--draft";
  if (status === "completed") return "pill pill--done";
  return "pill pill--muted";
}

function dayParts(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: "—", rest: "" };
  return {
    day: String(date.getDate()),
    rest: new Intl.DateTimeFormat("ru-RU", { month: "short", year: "numeric" }).format(date),
  };
}

export function OrganizerTournamentTable({ tournaments }: { tournaments: Tournament[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [rows, setRows] = useState(tournaments);

  useEffect(() => {
    setRows(tournaments);
  }, [tournaments]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((tournament) => {
      return (
        matchesFilter(tournament, filter) &&
        (category === "all" || tournament.category === category) &&
        (needle
          ? `${tournament.title} ${tournament.slug} ${tournament.clubName ?? ""} ${formatTournamentCreatorLabel(tournament.createdBy)}`
              .toLowerCase()
              .includes(needle)
          : true)
      );
    });
  }, [rows, filter, category, query]);

  const featured = filtered.find((item) => item.status === "live") ?? null;
  const rest = featured ? filtered.filter((item) => item.id !== featured.id) : filtered;

  return (
    <div>
      <div className="ttabs" role="tablist" aria-label="Статус турниров">
        {FILTERS.map((item) => {
          const count = rows.filter((tournament) => matchesFilter(tournament, item.value)).length;
          const on = filter === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={on}
              className={`ttab${on ? " is-active" : ""}`}
              onClick={() => setFilter(item.value)}
            >
              {item.label} <b>{count}</b>
            </button>
          );
        })}
      </div>

      <div className="pfilter">
        <label className="psearch">
          <span className="sr-only">Поиск турнира</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Название, клуб или slug" />
        </label>
        <div className="a-select">
          <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Категория">
            <option value="all">Все категории</option>
            {CATEGORIES.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="tlist">
        {filtered.length === 0 ? (
          <div className="tr-empty">
            {rows.length === 0
              ? "Пока нет турниров. Создайте первый — он появится здесь и в публичном календаре после публикации."
              : "По этому фильтру турниров нет."}
          </div>
        ) : null}

        {featured ? (
          <Switchable kind="tournament" itemKey={featured.id}>
          <article className="trow trow--feat">
            <Link className={`trow-thumb${featured.coverUrl ? " is-upload" : " is-fallback"}`} href={`/organizer/tournaments/${featured.id}`}>
              <TournamentLivePhoto tournamentId={featured.id} src={featured.coverUrl} alt="" plain />
              <span className="pill pill--live">
                <i />
                Идёт
              </span>
            </Link>
            <div className="trow-main">
              <div className="trow-top">
                <span className="cat" data-cat={featured.category}>
                  {featured.category}
                </span>
                <span>{TYPE_BY_VALUE[featured.type].label}</span>
                {featured.clubName ? <span>{featured.clubName}</span> : null}
              </div>
              <h2 className="trow-name">
                <Link href={`/organizer/tournaments/${featured.id}`}>{featured.title}</Link>
              </h2>
              <div className="trow-meta">
                <span>
                  <b>{featured.venue?.name || featured.clubName || "Площадка не указана"}</b>
                </span>
                <span>{formatDateShort(featured.startsAt)}</span>
                {featured.entryFee ? <span>взнос {formatMoney(featured.entryFee)}</span> : null}
              </div>
              <div className="occ" style={{ marginTop: 16, maxWidth: 340 }}>
                <div className="occ-t">
                  <span>
                    <b>{tournamentOccupiedCount(featured)}</b> / {featured.maxParticipants}
                  </span>
                </div>
                <div className="occ-bar">
                  <i
                    style={{
                      width: `${Math.min(100, Math.round((tournamentOccupiedCount(featured) / Math.max(1, featured.maxParticipants)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="trow-act">
              <Link className="abtn abtn--primary" href={`/organizer/tournaments/${featured.id}/live`}>
                Открыть панель
              </Link>
              <Link className="abtn" href={`/organizer/tournaments/${featured.id}`}>
                Карточка
              </Link>
              <TournamentRowActions
                id={featured.id}
                slug={featured.slug}
                title={featured.title}
                hidden={Boolean(featured.isHidden)}
                onHiddenChange={(hidden) =>
                  setRows((current) => current.map((item) => (item.id === featured.id ? { ...item, isHidden: hidden } : item)))
                }
                onRemoved={() => setRows((current) => current.filter((item) => item.id !== featured.id))}
              />
              <OwnerElementSwitch kind="tournament" itemKey={featured.id} label={featured.title} />
            </div>
          </article>
          </Switchable>
        ) : null}

        {rest.map((tournament) => {
          const occupied = tournamentOccupiedCount(tournament);
          const fill = Math.min(100, Math.round((occupied / Math.max(1, tournament.maxParticipants)) * 100));
          const parts = dayParts(tournament.startsAt);
          return (
            <Switchable kind="tournament" itemKey={tournament.id} key={tournament.id}>
            <article className="trow">
              <div className="tdate">
                <b>{parts.day}</b>
                <span>{parts.rest}</span>
              </div>
              <div className="trow-main">
                <div className="trow-top">
                  <span className="cat" data-cat={tournament.category}>
                    {tournament.category}
                  </span>
                  <span>{TYPE_BY_VALUE[tournament.type].label}</span>
                  <span>{FORMAT_LABEL[tournament.format]}</span>
                </div>
                <h3 className="trow-name">
                  <Link href={`/organizer/tournaments/${tournament.id}`}>{tournament.title}</Link>
                </h3>
                <div className="trow-meta">
                  <span>
                    <b>{tournament.clubName || tournament.venue?.name || "Клуб не указан"}</b>
                  </span>
                  <span>{formatDateShort(tournament.startsAt)}</span>
                  {tournament.entryFee ? (
                    <span>
                      взнос <b>{formatMoney(tournament.entryFee)}</b> · собрано {formatMoney(tournamentCollectedFees(tournament))}
                    </span>
                  ) : null}
                  {formatTournamentCreatorLabel(tournament.createdBy) ? (
                    <span>создатель {formatTournamentCreatorLabel(tournament.createdBy)}</span>
                  ) : null}
                </div>
              </div>
              <div className="trow-occ occ">
                <div className="occ-t">
                  <span>
                    <b>{occupied}</b> / {tournament.maxParticipants}
                  </span>
                </div>
                <div className={`occ-bar${fill >= 100 ? " is-full" : ""}`}>
                  <i style={{ width: `${fill}%` }} />
                </div>
              </div>
              <div className="trow-status">
                <span className={pillClass(tournament.status)}>
                  <i />
                  {STATUS_BY_VALUE[tournament.status]?.label ?? tournament.status}
                </span>
                {tournament.isHidden ? <small>Скрыт с сайта</small> : null}
                <TournamentRowActions
                  id={tournament.id}
                  slug={tournament.slug}
                  title={tournament.title}
                  hidden={Boolean(tournament.isHidden)}
                  onHiddenChange={(hidden) =>
                    setRows((current) => current.map((item) => (item.id === tournament.id ? { ...item, isHidden: hidden } : item)))
                  }
                  onRemoved={() => setRows((current) => current.filter((item) => item.id !== tournament.id))}
                />
                <OwnerElementSwitch kind="tournament" itemKey={tournament.id} label={tournament.title} />
              </div>
              <Link className="trow-arrow" href={`/organizer/tournaments/${tournament.id}`} aria-label={`Открыть ${tournament.title}`}>
                →
              </Link>
            </article>
            </Switchable>
          );
        })}
      </div>
    </div>
  );
}
