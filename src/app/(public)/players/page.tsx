import type { Metadata } from "next";
import Link from "next/link";
import { listPlayersWithRank, loadPublicCategories } from "@/lib/data";
import { categoryName, playerInitials } from "@/components/otla/helpers";
import { formatNumber, formatRating, publicCity, publicPlayerName } from "@/lib/utils";
import { ArrowIcon } from "@/components/otla/icons";

export const metadata: Metadata = {
  title: "Игроки",
  description: "Каталог игроков OTLA: рейтинг, категория, статистика побед и история матчей.",
};

export default async function PlayersPage() {
  const [rows, categories] = await Promise.all([listPlayersWithRank(), loadPublicCategories()]);

  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">ИГРА</span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>Игроки <em>лиги</em></h1>
          <div className="hero-aside" data-reveal data-delay="1">
            <p>Все участники турниров: рейтинг, категория и история матчей.</p>
            <div className="facts">
              <span><b>{rows.length}</b> в каталоге</span>
              <span><b>{categories.length}</b> категорий</span>
            </div>
          </div>
        </div>
      </section>
      <section className="rating-board-sec">
        <div className="wrap">
          <div className="rt-head">
            <span>#</span><span>Игрок</span><span>Категория</span><span>Турниры</span><span>Очки</span><span>Elo</span><span></span>
          </div>
          {rows.map((row, index) => (
            <Link key={row.player.id} className={`rt-row${index < 3 ? " is-podium" : ""}`} href={`/players/${row.player.slug}`} data-switch={`player:${row.player.id}`}>
              <span className="pos">{row.rank || index + 1}</span>
              <span className="rank-player">
                <span className={`avatar${index >= 3 ? " avatar--dark" : ""}`}>{playerInitials(row.player.firstName, row.player.lastName)}</span>
                <span><b>{publicPlayerName(row.player)}</b>{publicCity(row.player.city) ? <small>{publicCity(row.player.city)}</small> : null}</span>
              </span>
              <span className="rank-cat">{categoryName(row.player.category)}</span>
              <span className="tours">{row.player.tournamentsCount}</span>
              <span className="num primary">{formatNumber(row.player.points)}</span>
              <span className="num alt-col">{formatRating(row.player.rating)}</span>
              <span className="tour-arr"><ArrowIcon /></span>
            </Link>
          ))}
          {rows.length === 0 ? <p className="otla-empty">Игроков пока нет.</p> : null}
        </div>
      </section>
    </>
  );
}
