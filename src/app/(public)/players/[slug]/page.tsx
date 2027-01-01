import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getPlayerProfile } from "@/lib/data";
import { canonicalPlayerSlug } from "@/lib/player-slug";
import { CATEGORY_BY_SLUG } from "@/lib/domain";
import { SeasonYear } from "@/components/SeasonYear";
import { formatAwardAmount, formatAwardReason } from "@/lib/rating-award";
import { formatDate, formatDateShort, formatNumber, formatRating, publicPlayerName, publicPlayerNameLines, winRate } from "@/lib/utils";
import { categoryName } from "@/components/otla/helpers";
import { ArrowIcon } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";
import { OtlaFitText } from "@/components/otla/OtlaFitText";
import { userMediaSrc } from "@/lib/media";
import type { Match } from "@/lib/types";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const canonical = canonicalPlayerSlug(slug);
  if (canonical !== slug) {
    const moved = await getPlayerProfile(canonical);
    if (moved) permanentRedirect(`/players/${canonical}`);
  }
  const profile = await getPlayerProfile(slug);
  if (!profile) return { title: "Игрок не найден" };
  return {
    title: publicPlayerName(profile.player),
    description: `Профиль игрока OTLA: ${categoryName(profile.player.category)}, рейтинг ${formatRating(profile.player.rating)}.`,
  };
}

function opponentName(match: Match, playerId: string) {
  const mine = match.side1.playerIds.includes(playerId) ? 1 : 2;
  const other = mine === 1 ? match.side2 : match.side1;
  const names = (other.players ?? [])
    .map((item) => publicPlayerName(item))
    .filter(Boolean);
  return names.join(" / ") || other.label || "Соперник";
}

function won(match: Match, playerId: string) {
  if (!match.winner) return null;
  const mine = match.side1.playerIds.includes(playerId) ? 1 : 2;
  return match.winner === mine;
}

export default async function PlayerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const canonical = canonicalPlayerSlug(slug);
  if (canonical !== slug) {
    const moved = await getPlayerProfile(canonical);
    if (moved) permanentRedirect(`/players/${canonical}`);
  }
  const profile = await getPlayerProfile(slug);
  if (!profile) notFound();

  const { player, matches, awards, rank } = profile;
  const rate = winRate(player.wins, player.losses);
  const category = CATEGORY_BY_SLUG[player.category];
  const recent = matches.slice(0, 5);

  return (
    <div data-switch={`player:${player.id}`}>
      <section className="player-hero">
        <div className="wrap ph-grid">
          <div className="player-copy">
            <div className="kicker-row" data-reveal>
              <span>Профиль игрока</span>
              <span className="sep" />
              <span>Сезон <SeasonYear /></span>
              {player.city ? (
                <>
                  <span className="sep" />
                  <span>{player.city}</span>
                </>
              ) : null}
            </div>
            <OtlaFitText as="h1" className="display player-name" byLine data-reveal="">
              <span>{publicPlayerNameLines(player)[0]}</span>
              <span><em>{publicPlayerNameLines(player)[1]}</em></span>
            </OtlaFitText>
            <div className="player-tags" data-reveal data-delay="1">
              <span className="tag tag-solid">{categoryName(player.category)}</span>
              {player.city ? <span className="tag">{player.city}</span> : null}
              {player.memberSince ? <span className="tag">В лиге с {new Date(player.memberSince).getFullYear()}</span> : null}
            </div>
            <div className="player-actions" data-reveal data-delay="1">
              <Link className="btn btn-primary" href="/tournaments">Записаться на турнир <ArrowIcon /></Link>
              <Link className="link-line" href="/rating">Весь рейтинг <ArrowIcon /></Link>
            </div>
          </div>

          <figure className={`player-photo${userMediaSrc(player.avatarUrl) ? " is-upload" : ""}`} data-reveal data-delay="1">
            <OtlaImg src={userMediaSrc(player.avatarUrl) ?? "/otla/img/serve-duo.webp"} alt="" fallback="/otla/img/serve-duo.webp" />
            <div className="player-photo-meta">
              <span className="num">{rank ? `№${rank}` : "—"}</span>
              <span className="lbl"><b>{formatNumber(player.points)} очков</b>рейтинг лиги<br />Elo {formatRating(player.rating)}</span>
            </div>
          </figure>
        </div>

        <div className="wrap">
          <div className="player-stats" data-reveal>
            <div className="pstat"><b>{formatNumber(player.points)}</b><span>Очки сезона</span><small>лучшие 10 результатов</small></div>
            <div className="pstat"><b>{formatRating(player.rating)}</b><span>Elo</span><small>посев в сетке</small></div>
            <div className="pstat"><b>{player.wins}–{player.losses}</b><span>Матчи</span><small>{rate}% побед</small></div>
            <div className="pstat"><b>{String(player.titlesCount).padStart(2, "0")}</b><span>Титула</span><small>за карьеру в лиге</small></div>
          </div>
        </div>
      </section>

      <section className="player-body">
        <div className="wrap">
          <div className="player-grid">
            <div className="player-chart-col" data-reveal>
              <div className="pblock-num">01 / Динамика</div>
              <h2 className="pblock-title">Рейтинг и начисления</h2>
              {awards.length > 0 ? (
                <div className="achieve-list">
                  {awards.slice(0, 8).map((award) => (
                    <div className="achieve-row" key={award.id}>
                      <span className="year">{formatDateShort(award.createdAt)}</span>
                      <h3>
                        {award.tournamentSlug ? (
                          <Link href={`/tournaments/${award.tournamentSlug}`}>{award.tournamentTitle || "Турнир"}</Link>
                        ) : (
                          award.tournamentTitle || formatAwardReason(award.reason, award.kind)
                        )}
                      </h3>
                      <span className="res">{formatAwardAmount(award.pointsDelta, award.ratingDelta)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="otla-empty">Начислений пока нет.</p>
              )}
            </div>

            <div className="player-matches-col" data-reveal data-delay="1">
              <div className="pblock-num">02 / Матчи</div>
              <h2 className="pblock-title">Последние матчи</h2>
              {recent.length > 0 ? recent.map((match) => {
                const result = won(match, player.id);
                return (
                  <div className="match-row" key={match.id} data-switch={`match:${match.id}`}>
                    <span className={`match-mark ${result === true ? "w" : result === false ? "l" : ""}`}>{result === true ? "W" : result === false ? "L" : "·"}</span>
                    <div className="match-info"><b>{opponentName(match, player.id)}</b><small>{match.tournamentTitle} · {match.round || match.stage}</small></div>
                    <div className="match-score">{match.score || "—"}<small>{match.scheduledAt ? formatDate(match.scheduledAt) : ""}</small></div>
                  </div>
                );
              }) : <p className="otla-empty">Матчей пока нет.</p>}
              <p style={{ marginTop: 18 }}>
                <Link className="link-line" href="/players">Смотреть всех игроков <ArrowIcon /></Link>
              </p>
            </div>
          </div>

          <div className="achieve">
            <div className="achieve-head" data-reveal>
              <div className="pblock-num">03 / Профиль</div>
              <h2 className="pblock-title">О игроке</h2>
              <p className="muted" style={{ fontSize: 14, lineHeight: 1.65, maxWidth: "30ch", color: "var(--ice-2)" }}>
                {player.bio || category?.note || "Профиль игрока OTLA."}
              </p>
            </div>
            <div className="achieve-list" data-reveal data-delay="1">
              <div className="achieve-row">
                <span className="year">#{player.bestRank || rank || "—"}</span>
                <h3>Лучшая позиция в рейтинге</h3>
                <span className="res">{categoryName(player.category)}</span>
              </div>
              <div className="achieve-row">
                <span className="year">{player.tournamentsCount}</span>
                <h3>Турниров сыграно</h3>
                <span className="res silver">{player.memberSince ? formatDate(player.memberSince) : ""}</span>
              </div>
              {player.favoriteClub ? (
                <div className="achieve-row">
                  <span className="year">клуб</span>
                  <h3>Любимый клуб</h3>
                  <span className="res">{player.favoriteClub}</span>
                </div>
              ) : null}
              {player.playingStyle ? (
                <div className="achieve-row">
                  <span className="year">стиль</span>
                  <h3>Стиль игры</h3>
                  <span className="res">{player.playingStyle}</span>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
