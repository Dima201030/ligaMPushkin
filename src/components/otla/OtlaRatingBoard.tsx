"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { publicCategories, publicCategoryName, uniquePublicCategories } from "@/lib/domain";
import type { Category } from "@/lib/types";
import { formatClubName, formatNumber, formatRating, plural } from "@/lib/utils";
import { ArrowIcon, TrendDown, TrendFlat, TrendUp } from "./icons";
import { SeasonYear } from "@/components/SeasonYear";
import { OtlaFitText } from "./OtlaFitText";

export type OtlaRankRow = {
  position: number;
  previousPosition: number;
  playerId: string;
  slug: string;
  name: string;
  club: string;
  cat: string;
  catSlug: string;
  initials: string;
  points: number;
  elo: number;
  tournaments: number;
};

function trendClass(moved: number) {
  if (moved > 0) return "trend up";
  if (moved < 0) return "trend down";
  return "trend flat";
}

function Trend({ moved }: { moved: number }) {
  return (
    <span className={trendClass(moved)}>
      {moved > 0 ? <TrendUp /> : moved < 0 ? <TrendDown /> : <TrendFlat />}
      {Math.abs(moved)}
    </span>
  );
}

export function OtlaRatingBoard({
  rows,
  mode,
  tournamentCount,
  categories = publicCategories(),
}: {
  rows: OtlaRankRow[];
  mode: "home" | "page";
  tournamentCount?: number;
  categories?: Category[];
}) {
  const [metric, setMetric] = useState<"points" | "elo">("points");
  const [cat, setCat] = useState("all");
  const filterCategories = uniquePublicCategories(categories);

  const sorted = useMemo(() => {
    const key = metric;
    return rows
      .filter((row) => mode === "home" || cat === "all" || row.catSlug === cat)
      .slice()
      .sort((a, b) => b[key] - a[key]);
  }, [rows, metric, cat, mode]);

  const leader = sorted[0];
  const rest = mode === "home" ? sorted.slice(1, 10) : sorted;
  const mainLabel = metric === "elo" ? "Elo" : "Очки";
  const altLabel = metric === "elo" ? "Очки" : "Elo";

  return (
    <div data-rating-board={mode} data-rating-page={mode === "page" ? "" : undefined}>
      {mode === "page" ? (
        <section className="page-hero">
          <span className="ghost" aria-hidden="true">РЕЙТ</span>
          <div className="wrap page-hero-in">
            <div className="hero-lead">
              <div className="eyebrow">Сезон <SeasonYear /> · {tournamentCount != null ? `после ${tournamentCount} ${plural(tournamentCount, "турнира", "турниров", "турниров")}` : `${rows.length} ${plural(rows.length, "игрок", "игрока", "игроков")}`}</div>
              <h1 className="display">Рейтинг <em>лиги</em></h1>
            </div>
            <div className="hero-aside">
              <p>Очки считаются за лучшие 10 одиночных результатов за 52 недели. Elo отражает силу соперников и используется для посева в сетке.</p>
              <div className="rating-hero-switch">
                <span className="label">Показатель</span>
                <div className="switch" role="group" aria-label="Показатель рейтинга">
                  <button type="button" className={metric === "points" ? "is-active" : undefined} aria-pressed={metric === "points"} onClick={() => setMetric("points")}>Очки сезона</button>
                  <button type="button" className={metric === "elo" ? "is-active" : undefined} aria-pressed={metric === "elo"} onClick={() => setMetric("elo")}>Elo</button>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="rating-head" data-reveal>
          <div>
            <div className="sec-num">03 / Рейтинг</div>
            <h2 className="display">Кто ведёт <em>в сезоне</em></h2>
          </div>
          <div className="switch" role="group" aria-label="Показатель рейтинга">
            <button type="button" className={metric === "points" ? "is-active" : undefined} aria-pressed={metric === "points"} onClick={() => setMetric("points")}>Очки сезона</button>
            <button type="button" className={metric === "elo" ? "is-active" : undefined} aria-pressed={metric === "elo"} onClick={() => setMetric("elo")}>Elo</button>
          </div>
        </div>
      )}

      {mode === "page" ? (
        <section className="podium-wrap">
          <div className="wrap">
            <div className="podium">
              {sorted.slice(0, 3).map((row, index) => (
                <Link
                  key={row.slug}
                  href={`/players/${row.slug}`}
                  data-switch={`player:${row.playerId} rating:${row.playerId}`}
                  className={`podium-card podium-card--${index + 1}`}
                  data-reveal
                  data-delay={index ? String(index) : undefined}
                >
                  <div className="podium-top">
                    <span className="podium-rank">{String(index + 1).padStart(2, "0")}</span>
                    {index === 0 ? <span className="tag tag-solid">Лидер сезона</span> : null}
                  </div>
                  <div className="podium-id">
                    <span className={`avatar${index === 0 ? " avatar--lg" : ""}${index === 2 ? " avatar--dark" : ""}`}>{row.initials}</span>
                    <div>
                      <OtlaFitText className="podium-name">{row.name}</OtlaFitText>
                      <div className="podium-club">{row.club || row.cat}</div>
                    </div>
                  </div>
                  <div className="podium-foot">
                    <div className="podium-value">
                      <b>{metric === "elo" ? formatRating(row.elo) : formatNumber(row.points)}</b>
                      <span>{metric === "elo" ? "Elo рейтинг" : "Очки сезона"}</span>
                    </div>
                    <div className="podium-alt">
                      <span>{metric === "elo" ? "Очки" : "Elo"}</span>
                      <b>{metric === "elo" ? formatNumber(row.points) : formatRating(row.elo)}</b>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {mode === "home" ? (
        <div className="rating-grid">
          {leader ? (
            <article className="leader" data-reveal>
              <div className="leader-top">
                <div className="leader-id">
                  <span className="avatar avatar--lg">{leader.initials}</span>
                  <div>
                    <OtlaFitText className="leader-name">{leader.name}</OtlaFitText>
                    <div className="leader-club">{leader.club || leader.cat}</div>
                  </div>
                </div>
                <span className="tag tag-soft">#1</span>
              </div>
              <div className="leader-score">
                <div>
                  <b>{metric === "elo" ? formatRating(leader.elo) : formatNumber(leader.points)}</b>
                  <span>{metric === "elo" ? "Elo рейтинг" : "Очки сезона"}</span>
                </div>
                <div className="leader-elo">
                  <span>{metric === "elo" ? "Очки сезона" : "Elo для посева"}</span>
                  <b>{metric === "elo" ? formatNumber(leader.points) : formatRating(leader.elo)}</b>
                </div>
              </div>
              <div className="leader-foot">
                <span className="meta">{leader.tournaments > 0 ? `${leader.tournaments} ${plural(leader.tournaments, "турнир", "турнира", "турниров")}` : ""}</span>
                <Link className="link-line" href={`/players/${leader.slug}`}>Профиль игрока <ArrowIcon /></Link>
              </div>
            </article>
          ) : (
            <p className="otla-empty">Рейтинг появится после первых сыгранных матчей.</p>
          )}

          <div className="rank-panel" data-reveal data-delay="1">
            <div className="rank-cols">
              <span>#</span><span>Игрок</span><span>Категория</span><span className="num">{mainLabel}</span><span className="num">{altLabel}</span><span className="num">Динамика</span>
            </div>
            {rest.map((row, index) => {
              const moved = row.previousPosition - row.position;
              return (
                <Link key={row.slug} className={`rank-row${index < 3 ? " is-top" : ""}`} href={`/players/${row.slug}`} data-switch={`player:${row.playerId} rating:${row.playerId}`}>
                  <span className="pos">{String(index + 2).padStart(2, "0")}</span>
                  <span className="rank-player"><span className={`avatar${index >= 2 ? " avatar--dark" : ""}`}>{row.initials}</span><span><b>{row.name}</b><small>{[formatClubName(row.club), row.tournaments > 0 ? `${row.tournaments} ${plural(row.tournaments, "турнир", "турнира", "турниров")}` : ""].filter(Boolean).join(" · ")}</small></span></span>
                  <span className="rank-cat">{row.cat}</span>
                  <span className="num primary">{metric === "elo" ? formatRating(row.elo) : formatNumber(row.points)}</span>
                  <span className="num alt-col">{metric === "elo" ? formatNumber(row.points) : formatRating(row.elo)}</span>
                  <Trend moved={moved} />
                </Link>
              );
            })}
            <div className="rank-foot">
              <p>Лучшие 10 одиночных результатов за 52 недели. Elo — для посева в сетке.</p>
              <Link className="link-line" href="/rating">Полный рейтинг <ArrowIcon /></Link>
            </div>
          </div>
        </div>
      ) : (
        <section className="rating-board-sec">
          <div className="wrap">
            <div className="rating-tabs">
              <div className="cat-filters" role="group" aria-label="Категория игроков">
                <button type="button" className={cat === "all" ? "is-active" : undefined} onClick={() => setCat("all")}>Все игроки</button>
                {filterCategories.map((item) => (
                  <button key={item.slug} type="button" className={cat === item.slug ? "is-active" : undefined} onClick={() => setCat(item.slug)}>
                    {publicCategoryName(item.slug)}
                  </button>
                ))}
              </div>
              <div className="rating-list-head">
                <h2>Таблица сезона</h2>
              </div>
            </div>
            <div className="rt-head">
              <span>#</span><span>Игрок</span><span>Категория</span><span>Турниры</span><span>{mainLabel}</span><span>{altLabel}</span><span>Динамика</span>
            </div>
            <div>
              {sorted.map((row, index) => {
                const moved = row.previousPosition - row.position;
                return (
                  <Link key={row.slug} className={`rt-row${index < 3 ? " is-podium" : ""}`} href={`/players/${row.slug}`} data-switch={`player:${row.playerId} rating:${row.playerId}`}>
                    <span className="pos">{index + 1}</span>
                    <span className="rank-player"><span className={`avatar${index >= 3 ? " avatar--dark" : ""}`}>{row.initials}</span><span><b>{row.name}</b>{formatClubName(row.club) ? <small>{formatClubName(row.club)}</small> : null}</span></span>
                    <span className="rank-cat">{row.cat}</span>
                    <span className="tours">{row.tournaments > 0 ? row.tournaments : "—"}</span>
                    <span className="num primary">{metric === "elo" ? formatRating(row.elo) : formatNumber(row.points)}</span>
                    <span className="num alt-col">{metric === "elo" ? formatNumber(row.points) : formatRating(row.elo)}</span>
                    <Trend moved={moved} />
                  </Link>
                );
              })}
            </div>
            {sorted.length === 0 ? <p className="otla-empty">В этой категории пока нет игроков.</p> : null}
            <div className="rt-foot">
              <span>Показаны игроки, сыгравшие хотя бы один турнир. Посев — по Elo.</span>
              <Link className="link-line" href="/tournaments">Календарь турниров <ArrowIcon /></Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
