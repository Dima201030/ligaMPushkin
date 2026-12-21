import Link from "next/link";
import {
  ArrowRight,
  Building2,
  MapPin,
  Trophy,
  Users,
} from "lucide-react";
import { getHomeData } from "@/lib/data";
import { fetchSession } from "@/lib/api/auth";
import { tournamentPath } from "@/lib/club/tenant";
import { clubCoverSrc } from "@/lib/club/cover";
import { CLUB, TYPE_BY_VALUE } from "@/lib/domain";
import { formatDayMonth, formatNumber, formatRating, formatTime } from "@/lib/utils";
import { CategoryText, StatusPill } from "@/components/ui/Badges";
import { Avatar } from "@/components/ui/Avatar";

export default async function HomePage() {
  const [data, session] = await Promise.all([
    getHomeData(),
    fetchSession().catch(() => null),
  ]);
  const featured = data.upcoming[0] ?? data.heroTournament;
  const listing = data.upcoming.length > 0 ? data.upcoming : data.recent;
  const listingTitle = data.upcoming.length > 0 ? "Ближайшие турниры" : "Недавние турниры";
  const listingHref = data.upcoming.length > 0 ? "/tournaments" : "/tournaments?view=completed";
  const cities = [...new Set(data.clubs.map((club) => club.city.trim()).filter(Boolean))];
  const profile = session?.profile;

  return (
    <div className="league-home">
      <div className="league-home-main">
        <section className="league-hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero.jpg" alt="" className="league-hero-photo" />
          <div className="league-hero-shade" aria-hidden="true" />
          <div className="league-hero-copy">
            <p className="league-kicker">{CLUB.productName}</p>
            <h1>Открытая теннисная лига</h1>
            <p className="league-hero-lead">Соревнования. Рейтинг. Сообщество.</p>
            {cities.length > 0 ? (
              <p className="league-hero-cities">
                <MapPin className="size-3.5" aria-hidden="true" />
                {cities.join(" · ")}
              </p>
            ) : null}
          </div>
        </section>

        <section className="league-stats" aria-label="Сводка лиги">
          <div>
            <Trophy className="size-4 text-sky" aria-hidden="true" />
            <p className="league-stat-value">{formatNumber(data.stats.activeTournaments)}</p>
            <p className="league-stat-label">открытых турниров</p>
          </div>
          <div>
            <Users className="size-4 text-sky" aria-hidden="true" />
            <p className="league-stat-value">{formatNumber(data.stats.players)}</p>
            <p className="league-stat-label">игроков в рейтинге</p>
          </div>
          <div>
            <Building2 className="size-4 text-sky" aria-hidden="true" />
            <p className="league-stat-value">{formatNumber(data.stats.clubs)}</p>
            <p className="league-stat-label">клубов-партнёров</p>
          </div>
          <div>
            <Trophy className="size-4 text-sky" aria-hidden="true" />
            <p className="league-stat-value">{formatNumber(data.stats.completedTournaments)}</p>
            <p className="league-stat-label">завершённых турниров</p>
          </div>
        </section>

        <div className="league-split">
          <section className="league-panel">
            <div className="league-panel-head">
              <h2>{listingTitle}</h2>
              <Link href={listingHref}>
                Все турниры
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {listing.length === 0 ? (
              <p className="league-empty">
                Открытых турниров пока нет. Расписание появится, когда организатор опубликует соревнование.
              </p>
            ) : (
              <article className="league-feature">
                <div className="league-feature-cover">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={featured?.coverUrl || "/images/news-tournament.jpg"}
                    alt=""
                  />
                </div>
                <div className="league-feature-body">
                  {featured ? (
                    <>
                      <p className="league-feature-date">
                        {formatDayMonth(featured.startsAt)}
                        {featured.endsAt ? ` – ${formatDayMonth(featured.endsAt)}` : ""}
                      </p>
                      <h3>{featured.title}</h3>
                      <p className="league-feature-meta">
                        <CategoryText category={featured.category} tone="dark" />
                        {" · "}
                        {TYPE_BY_VALUE[featured.type].label}
                      </p>
                      {featured.clubName ? (
                        <p className="league-feature-club">
                          <MapPin className="size-3.5" aria-hidden="true" />
                          {featured.clubName}
                        </p>
                      ) : null}
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <StatusPill status={featured.status} tone="dark" />
                        <Link
                          href={tournamentPath(featured.clubSlug, featured.slug)}
                          className="btn btn-primary btn-sm"
                        >
                          {featured.status === "registration_open" ? "Зарегистрироваться" : "Открыть турнир"}
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </>
                  ) : null}
                </div>
              </article>
            )}

            {listing.length > 1 ? (
              <ul className="league-mini-list">
                {listing.slice(1).map((tournament) => (
                  <li key={tournament.id}>
                    <Link href={tournamentPath(tournament.clubSlug, tournament.slug)}>
                      <span>
                        {formatDayMonth(tournament.startsAt)} · {formatTime(tournament.startsAt)}
                      </span>
                      <strong>{tournament.title}</strong>
                      <em>{tournament.clubName ?? "Турнир"}</em>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section className="league-panel">
            <div className="league-panel-head">
              <h2>Текущий рейтинг</h2>
              <Link href="/rating">
                Полный рейтинг
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            {data.top.length === 0 ? (
              <p className="league-empty">В рейтинге пока никого нет.</p>
            ) : (
              <ol className="league-rank">
                {data.top.map(({ position, points, player }) => (
                  <li key={player.id}>
                    <Link href={`/players/${player.slug}`}>
                      <span className="league-rank-pos">{position}</span>
                      <Avatar firstName={player.firstName} lastName={player.lastName} size="sm" />
                      <span className="league-rank-name">
                        {player.firstName} {player.lastName}
                      </span>
                      <span className="league-rank-points">{formatNumber(points)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <section className="league-panel">
          <div className="league-panel-head">
            <h2>Клубы лиги</h2>
            <Link href="/clubs">
              Все клубы
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
          {data.clubs.length === 0 ? (
            <p className="league-empty">Клубы появятся, когда организатор добавит площадку.</p>
          ) : (
            <ul className="league-clubs">
              {data.clubs.map((club, index) => (
                <li key={club.id}>
                  <Link href={`/clubs/${encodeURIComponent(club.slug)}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={clubCoverSrc(club.slug, index)} alt="" />
                    <span className="league-club-name">{club.name}</span>
                    {club.city ? (
                      <span className="league-club-city">
                        <MapPin className="size-3" aria-hidden="true" />
                        {club.city}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {data.news.length > 0 ? (
          <section className="league-panel">
            <div className="league-panel-head">
              <h2>Журнал</h2>
              <Link href="/news">
                Все публикации
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
            <ul className="league-news">
              {data.news.map((post) => (
                <li key={post.id}>
                  <Link href={`/news/${post.slug}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={post.coverUrl} alt="" />
                    <span>{post.tag}</span>
                    <strong>{post.title}</strong>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <aside className="league-rail" aria-label="Кабинет и ближайшее событие">
        <section className="league-rail-card">
          {session ? (
            <>
              <div className="league-rail-user">
                <Avatar
                  firstName={session.user.firstName}
                  lastName={session.user.lastName}
                  src={profile?.avatarUrl}
                  size="md"
                />
                <div>
                  <p className="league-rail-name">
                    {session.user.firstName} {session.user.lastName}
                  </p>
                  <p className="league-rail-role">Игрок лиги</p>
                </div>
              </div>
              {profile ? (
                <div className="league-rail-rating">
                  <p>Ваш рейтинг</p>
                  <strong>{formatRating(profile.rating)}</strong>
                  <span>{formatNumber(profile.points)} очков</span>
                </div>
              ) : null}
              <Link href="/cabinet" className="btn btn-secondary btn-sm mt-4 w-full">
                Кабинет
              </Link>
            </>
          ) : (
            <>
              <p className="league-kicker">Личный кабинет</p>
              <h2>Следите за своими матчами</h2>
              <p className="league-rail-copy">
                Войдите, чтобы видеть заявки, расписание и позицию в рейтинге.
              </p>
              <Link href="/login" className="btn btn-primary btn-sm mt-4 w-full">
                Войти
              </Link>
              <Link href="/register" className="btn btn-secondary btn-sm mt-2 w-full">
                Создать аккаунт
              </Link>
            </>
          )}
        </section>

        <section className="league-rail-card">
          <p className="league-kicker">Ближайшее событие</p>
          {data.upcoming[0] ? (
            <>
              <h2>{data.upcoming[0].title}</h2>
              <p className="league-rail-copy">
                {formatDayMonth(data.upcoming[0].startsAt)}, {formatTime(data.upcoming[0].startsAt)}
                {data.upcoming[0].clubName ? ` · ${data.upcoming[0].clubName}` : ""}
              </p>
              <Link
                href={tournamentPath(data.upcoming[0].clubSlug, data.upcoming[0].slug)}
                className="btn btn-secondary btn-sm mt-4 w-full"
              >
                Подробнее
              </Link>
            </>
          ) : (
            <>
              <h2>Открытых турниров нет</h2>
              <p className="league-rail-copy">
                Когда организатор опубликует соревнование, оно появится в календаре.
              </p>
              <Link href="/tournaments?view=completed" className="btn btn-secondary btn-sm mt-4 w-full">
                Завершённые турниры
              </Link>
            </>
          )}
        </section>

        <section className="league-promo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/club/coaching.webp" alt="" />
          <div>
            <h2>Ваша теннисная лига</h2>
            <Link href="/tournaments" className="btn btn-primary btn-sm mt-4">
              Узнать больше
            </Link>
          </div>
        </section>
      </aside>
    </div>
  );
}
