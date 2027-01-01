"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { publicCategories, publicCategoryName, uniquePublicCategories } from "@/lib/domain";
import type { Category, Tournament } from "@/lib/types";
import { tournamentPath } from "@/lib/club/tenant";
import {
  capacityLabel,
  tournamentCategoryLabel,
  clubLabel,
  dayNum,
  feeLabel,
  fillPercent,
  freeSpots,
  isUpcomingStatus,
  monthShort,
  hasUploadedCover,
  occupied,
  typeLabel,
  yearNum,
} from "./helpers";
import { plural } from "@/lib/utils";
import { ArrowIcon, mockPhoto } from "./icons";
import { TournamentLivePhoto } from "@/components/TournamentLivePhoto";
import { userMediaSrc } from "@/lib/media";

export function OtlaTournamentsBoard({
  upcoming,
  completed,
  initialView,
  categories = publicCategories(),
}: {
  upcoming: Tournament[];
  completed: Tournament[];
  initialView?: "completed";
  categories?: Category[];
}) {
  const [status, setStatus] = useState<"upcoming" | "done">(initialView === "completed" ? "done" : "upcoming");
  const [cat, setCat] = useState("all");
  const filterCategories = uniquePublicCategories(categories);

  const rows = useMemo(() => {
    const source = status === "done" ? completed : upcoming.filter((item) => isUpcomingStatus(item.status));
    return source.filter((item) => cat === "all" || item.category === cat);
  }, [status, cat, upcoming, completed]);

  return (
    <div data-tournaments>
      <div className="tour-bar">
        <div className="wrap tour-bar-in">
          <div className="switch" role="tablist" aria-label="Статус турниров">
            <button type="button" role="tab" className={status === "upcoming" ? "is-active" : undefined} aria-selected={status === "upcoming"} onClick={() => setStatus("upcoming")}>Предстоящие</button>
            <button type="button" role="tab" className={status === "done" ? "is-active" : undefined} aria-selected={status === "done"} onClick={() => setStatus("done")}>Завершённые</button>
          </div>
          <div className="cat-filters" role="group" aria-label="Категория">
            <button type="button" className={cat === "all" ? "is-active" : undefined} onClick={() => setCat("all")}>Все</button>
            {filterCategories.map((item) => (
              <button key={item.slug} type="button" className={cat === item.slug ? "is-active" : undefined} onClick={() => setCat(item.slug)}>
                {publicCategoryName(item.slug)}
              </button>
            ))}
          </div>
          <span className="tour-count"><b>{rows.length}</b> найдено</span>
        </div>
      </div>

      <section className="tour-section">
        <div className="wrap">
          <div className="tour-list">
            {rows.map((tournament, index) => {
              const href = tournamentPath(tournament.clubSlug, tournament.slug);
              const featured = index === 0 && status === "upcoming";
              const free = freeSpots(tournament);
              return (
                <Link
                  key={tournament.id}
                  className={`tour-row${featured ? " tour-row--feat" : ""}`}
                  href={href}
                  data-reveal
                  data-switch={`tournament:${tournament.id}`}
                >
                  {featured ? (
                    <span className={`tour-thumb${hasUploadedCover(tournament.coverUrl) ? " is-upload" : ""}`}>
                      <TournamentLivePhoto
                        tournamentId={tournament.id}
                        src={userMediaSrc(tournament.coverUrl)}
                        fallback={mockPhoto(index)}
                        alt=""
                      />
                    </span>
                  ) : (
                    <div className="tour-date"><b>{dayNum(tournament.startsAt)}</b><span>{monthShort(tournament.startsAt)}<br />{yearNum(tournament.startsAt)}</span></div>
                  )}
                  <div className="tour-main">
                    <span className="tag">{tournamentCategoryLabel(tournament.title, tournament.category)}{tournament.status === "registration_open" ? " · Регистрация открыта" : ""}</span>
                    <span className="tour-name">{tournament.title}</span>
                    <div className="tour-meta">
                      <span><b>{clubLabel(tournament)}</b>{tournament.venue.address ? ` · ${tournament.venue.address}` : ""}</span>
                      <span>{typeLabel(tournament)} · {capacityLabel(tournament)}</span>
                      <span>{feeLabel(tournament)}</span>
                    </div>
                  </div>
                  <div className="tour-side">
                    {status === "done" ? (
                      <div className="tour-done-note"><b>Завершён</b>{tournamentCategoryLabel(tournament.title, tournament.category)}</div>
                    ) : (
                      <>
                        <div className="spots-head"><span><b>{occupied(tournament)}</b> из {tournament.maxParticipants}</span><span className="left">{free > 0 ? `${free} ${tournament.type === "doubles" || tournament.type === "mixed" ? plural(free, "пара", "пары", "пар") : plural(free, "место", "места", "мест")}` : "лист ожидания"}</span></div>
                        <div className="bar"><i style={{ width: `${fillPercent(tournament)}%` }} /></div>
                      </>
                    )}
                  </div>
                  <span className="tour-arr"><ArrowIcon /></span>
                </Link>
              );
            })}
          </div>
          {rows.length === 0 ? (
            <p className="tour-empty">
              {status === "upcoming" && cat === "all"
                ? "Предстоящих турниров пока нет"
                : status === "done" && cat === "all"
                  ? "Завершённых турниров пока нет"
                  : "В этой категории пока нет турниров. Выберите другую категорию или статус."}
            </p>
          ) : null}
          <div className="tour-cta" data-reveal>
            <div>
              <h3>Не знаете, с какой категории начать?</h3>
              <p>Организатор сверит ваш уровень при подтверждении профиля и подскажет первый подходящий турнир.</p>
            </div>
            <Link className="btn btn-primary" href="/register">Подать заявку <ArrowIcon /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
