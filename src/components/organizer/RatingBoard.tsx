"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { RankingRow } from "@/lib/api/rankings";
import { CATEGORIES } from "@/lib/domain";
import { formatNumber, formatRating } from "@/lib/utils";

function moveClass(diff: number, previous: number) {
  if (previous <= 0) return "rr-move rr-move--new";
  if (diff > 0) return "rr-move rr-move--up";
  if (diff < 0) return "rr-move rr-move--down";
  return "rr-move rr-move--same";
}

function moveLabel(diff: number, previous: number) {
  if (previous <= 0) return "new";
  if (diff > 0) return `+${diff}`;
  if (diff < 0) return String(diff);
  return "—";
}

export function RatingBoard({ ranking }: { ranking: RankingRow[] }) {
  const [category, setCategory] = useState("all");
  const rows = useMemo(
    () => ranking.filter((row) => category === "all" || row.category === category),
    [ranking, category],
  );

  return (
    <section className="pnl rating-main" aria-label="Таблица рейтинга">
      <div className="pnl-head">
        <div>
          <div className="pnl-eyebrow">Таблица · сезон</div>
          <h2 className="pnl-title">Движение позиций</h2>
          <p className="pnl-sub">Стрелка — изменение места после последнего снимка. Очки и Elo берутся из живых данных.</p>
        </div>
        <Link className="pnl-link" href="https://otla.space/rating">
          Публичный рейтинг
        </Link>
      </div>
      <div className="pfilter rating-filter">
        <div className="pfilter-cats" role="tablist" aria-label="Категория игроков">
          <button type="button" className={category === "all" ? "is-active" : ""} onClick={() => setCategory("all")}>
            Все <b>{ranking.length}</b>
          </button>
          {CATEGORIES.map((item) => {
            const count = ranking.filter((row) => row.category === item.slug).length;
            if (!count) return null;
            return (
              <button
                key={item.slug}
                type="button"
                className={category === item.slug ? "is-active" : ""}
                onClick={() => setCategory(item.slug)}
              >
                {item.name} <b>{count}</b>
              </button>
            );
          })}
        </div>
        <span className="rating-count">
          Показано <b>{rows.length}</b> из {ranking.length}
        </span>
      </div>
      <div className="scroll-hint">Листайте таблицу вбок →</div>
      <div className="rscroll">
        <div className="rtable">
          <div className="rth">
            <span>#</span>
            <span>Δ</span>
            <span>Игрок</span>
            <span>Город</span>
            <span>Категория</span>
            <span>Очки</span>
            <span>Elo</span>
            <span>Матчи</span>
            <span />
          </div>
          {rows.length === 0 ? (
            <div className="pempty">
              <b>В этой категории пока нет строк</b>
              <span>Рейтинг появится после снимка и подтверждённых матчей.</span>
            </div>
          ) : (
            rows.map((row) => {
              const diff = row.previousPosition - row.position;
              const initials = `${(row.player.lastName[0] ?? "").toUpperCase()}${(row.player.firstName[0] ?? "").toUpperCase()}`;
              return (
                <Link key={row.playerId} className="rr" href={`https://otla.space/players/${row.player.slug}`}>
                  <span className="rr-pos">{String(row.position).padStart(2, "0")}</span>
                  <span className={moveClass(diff, row.previousPosition)}>{moveLabel(diff, row.previousPosition)}</span>
                  <span className="rr-player">
                    <span className="adm-ava adm-ava--sm">{initials || "—"}</span>
                    <span>
                      <b>
                        {row.player.lastName} {row.player.firstName}
                      </b>
                      <small>
                        {row.player.wins}–{row.player.losses}
                      </small>
                    </span>
                  </span>
                  <span className="rr-club">{row.player.city || "—"}</span>
                  <span className="cat" data-cat={row.category}>
                    {row.category}
                  </span>
                  <span className="num primary">{formatNumber(row.points)}</span>
                  <span className="num">{formatRating(row.rating)}</span>
                  <span className="num">{row.player.wins + row.player.losses}</span>
                  <span className="pt-arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
