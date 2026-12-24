import Link from "next/link";
import { getHomeData, loadPublicCategories } from "@/lib/data";
import { tournamentPath } from "@/lib/club/tenant";
import { CLUB } from "@/lib/domain";
import { formatClubName, formatDate, plural, pluralizeClubs, pluralizeTournaments, publicCity, readingTimeLabel } from "@/lib/utils";
import { userMediaSrc } from "@/lib/media";
import { OtlaRatingBoard } from "@/components/otla/OtlaRatingBoard";
import { toRankRows } from "@/components/otla/rank";
import {
  capacityLabel,
  tournamentCategoryLabel,
  clubLabel,
  dayNum,
  feeLabel,
  fillPercent,
  monthGenitive,
  monthShort,
  occupied,
  spotsLabel,
  tournamentCover,
  typeLabel,
} from "@/components/otla/helpers";
import { ArrowIcon, HeroBall } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";

export default async function HomePage() {
  const [data, categories] = await Promise.all([getHomeData(), loadPublicCategories()]);
  const listing = data.upcoming.length > 0 ? data.upcoming : data.recent;
  const featured = listing[0] ?? data.heroTournament;
  const rest = listing.slice(1, 5);
  const next = data.upcoming[0] ?? listing[0] ?? data.heroTournament;
  const cities = [...new Set(data.clubs.map((club) => publicCity(club.city)).filter(Boolean))];
  const tickerItems = [
    ...listing.slice(0, 4).map((item) => ({
      title: item.title,
      meta: [
        `${dayNum(item.startsAt)} ${monthGenitive(item.startsAt)}`,
        tournamentCategoryLabel(item.title, item.category),
        clubLabel(item),
        item.status === "completed" ? "завершён" : item.status === "cancelled" ? "отменён" : "",
      ].filter(Boolean).join(" · "),
    })),
    {
      title: `Сезон ${CLUB.season}`,
      meta: `${pluralizeTournaments(data.stats.tournaments)} · ${pluralizeClubs(data.stats.clubs)}`,
    },
  ];
  const rankRows = toRankRows(data.top);
  const news = data.news;

  return (
    <>
      <section className="hero">
        <div className="hero-media">
          <OtlaImg src="/otla/img/hero-court.webp" alt="Синий теннисный корт с сеткой" fetchPriority="high" />
          <div className="hero-media-cap">
            <b>{formatClubName(featured?.venue.name) || "Корт лиги"}</b>
            <span>{cities[0] || formatClubName(featured?.clubName) || "OTLA"}</span>
          </div>
        </div>
        <div className="wrap hero-in">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="ball-dot" />
              <span>Open Tennis League Association</span>
              <i />
              <span>Сезон {CLUB.season}</span>
            </div>
            <h1 className="display hero-title">
              <span className="row">Сезон</span>
              <span className="row indent">Открыт <HeroBall /></span>
            </h1>
            <p className="hero-sub">Открытая лига взрослого любительского тенниса. Честный рейтинг и сетки, где всё понятно без переписок.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/tournaments">Выбрать турнир <ArrowIcon /></Link>
              <Link className="link-line" href="/rating">Смотреть рейтинг <ArrowIcon /></Link>
            </div>
          </div>
          <div className="hero-foot">
            <div className="hero-next">
              <span className="pill-live">{data.upcoming.length ? "Ближайший старт" : "Последний турнир"}</span>
              <span>
                {next ? (
                  <Link href={tournamentPath(next.clubSlug, next.slug)}>
                    {dayNum(next.startsAt)} {monthGenitive(next.startsAt)} — {next.title}
                    {next.category ? ` · ${tournamentCategoryLabel(next.title, next.category)}` : ""}
                  </Link>
                ) : (
                  "Календарь сезона скоро обновится"
                )}
              </span>
            </div>
            <span className="hero-scroll">Листайте <span /></span>
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...tickerItems, ...tickerItems].map((item, index) => (
            <span className="ticker-item" key={`${item.title}-${index}`}>
              <i /><b>{item.title}</b> · {item.meta}
            </span>
          ))}
        </div>
      </div>

      <section className="sec calendar" id="calendar">
        <div className="wrap">
          <header className="sec-head" data-reveal>
            <div className="sec-num">01 / Календарь</div>
            <h2 className="sec-title display">{data.upcoming.length ? <>Ближайшие <em>турниры</em></> : <>Недавние <em>турниры</em></>}</h2>
            <div className="sec-aside">
              <p>Категория, клуб, формат и свободные места — в одном списке. Запись открывается на странице турнира.</p>
              <Link className="link-line" href={data.upcoming.length ? "/tournaments" : "/tournaments?view=completed"}>Весь календарь сезона <ArrowIcon /></Link>
            </div>
          </header>

          {featured ? (
            <div className="cal-grid">
              <article className="feat" data-reveal>
                <Link className="feat-media" href={tournamentPath(featured.clubSlug, featured.slug)} aria-label={`${featured.title} — открыть турнир`}>
                  <OtlaImg src={tournamentCover(featured, 0)} alt="" />
                  <span className="tag tag-solid feat-tag">{tournamentCategoryLabel(featured.title, featured.category)}</span>
                  <span className="feat-date"><b>{dayNum(featured.startsAt)}</b><span>{monthGenitive(featured.startsAt)}<br />{new Date(featured.startsAt).getFullYear()}</span></span>
                </Link>
                <div className="feat-body">
                  <h3>{featured.title}</h3>
                  <div className="feat-meta">
                    <span>{clubLabel(featured)}</span>
                    <span>{typeLabel(featured)} · {capacityLabel(featured)}</span>
                    <span>{feeLabel(featured)}</span>
                  </div>
                  <div className="spots">
                    <div className="spots-head"><span>{featured.status === "completed" || featured.status === "cancelled" ? <><b>{occupied(featured)}</b> {featured.type === "doubles" || featured.type === "mixed" ? plural(occupied(featured), "пара", "пары", "пар") : plural(occupied(featured), "игрок", "игрока", "игроков")}</> : <><b>{occupied(featured)}</b> из {featured.maxParticipants} записано</>}</span><span className="left">{spotsLabel(featured)}</span></div>
                    {featured.status === "completed" || featured.status === "cancelled" ? null : (
                      <div className="bar"><i style={{ width: `${fillPercent(featured)}%` }} /></div>
                    )}
                  </div>
                  <Link className="btn btn-primary" href={tournamentPath(featured.clubSlug, featured.slug)}>Открыть турнир <ArrowIcon /></Link>
                </div>
              </article>

              <ol className="cal-list" data-reveal data-delay="1">
                {rest.map((item) => (
                  <li key={item.id}>
                    <Link className="cal-row" href={tournamentPath(item.clubSlug, item.slug)}>
                      <div className="cal-date"><b>{dayNum(item.startsAt)}</b><span>{monthShort(item.startsAt)}</span></div>
                      <div className="cal-info">
                        <span className="tag">{tournamentCategoryLabel(item.title, item.category)}</span>
                        <span className="cal-name">{item.title}</span>
                        <span className="cal-meta">{clubLabel(item)} · {typeLabel(item)} · {feeLabel(item)}</span>
                      </div>
                      <div className="cal-side">
                        <span className={`cal-spots${spotsLabel(item).includes("лист") || occupied(item) / Math.max(item.maxParticipants, 1) > 0.7 ? " low" : ""}`}>{spotsLabel(item)}</span>
                        <span className="cal-arr"><ArrowIcon /></span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="otla-empty">Турниров пока нет. Календарь появится, когда организатор опубликует старт.</p>
          )}
        </div>
      </section>

      <section className="sec season" id="season">
        <div className="wrap">
          <div className="season-grid">
            <div className="season-copy" data-reveal>
              <div>
                <div className="sec-num">02 / Сезон в цифрах</div>
                <h2 className="display">Лига считается <em>по матчам</em></h2>
                <p>Каждый результат попадает в рейтинг: очки за 52 недели и Elo для посева в сетке. Никаких ручных таблиц и договорных мест — только сыгранные матчи.</p>
              </div>
              <div className="season-note">
                <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="16" cy="16" r="12" stroke="#4fd9ff" /><path d="M8 9c5 3 5 11 0 14M24 9c-5 3-5 11 0 14" stroke="#4fd9ff" /></svg>
                <span>Рейтинг обновляется после каждого завершённого турнира. Посев в сетке — по Elo.</span>
              </div>
            </div>

            <figure className="season-photo" data-reveal data-delay="1">
              <OtlaImg src="/otla/img/clay-aerial-duo.webp" alt="Корт сверху: игроки на двух площадках" />
              <figcaption><b>Аэросъёмка · корты</b><span>OTLA · {CLUB.season}</span></figcaption>
            </figure>

            <div className="season-stats" data-reveal data-delay="2">
              <div className="stat"><b>{data.stats.players}</b><span>{plural(data.stats.players, "игрок", "игрока", "игроков")} в рейтинге</span></div>
              <div className="stat"><b>{data.stats.tournaments}</b><span>{plural(data.stats.tournaments, "турнир", "турнира", "турниров")} в сезоне</span></div>
              <div className="stat"><b>{data.stats.clubs}</b><span>{plural(data.stats.clubs, "клуб", "клуба", "клубов")}-партнёров</span></div>
              <div className="stat"><b>{data.stats.completedTournaments}</b><span>{plural(data.stats.completedTournaments, "завершённый турнир", "завершённых турнира", "завершённых турниров")}</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec rating-sec" id="rating">
        <div className="wrap">
          <OtlaRatingBoard rows={rankRows} mode="home" />
        </div>
      </section>

      <section className="statement">
        <OtlaImg src="/otla/img/closeup-duo.webp" alt="Ракетка и мяч на синем корте крупным планом" />
        <div className="wrap statement-in" data-reveal>
          <h2 className="display"><span>Не для профи.</span><span>Для тех, <em>кто играет.</em></span></h2>
          <div className="statement-note">
            <b>{categories.length === 4 ? "Четыре категории" : `${categories.length} категорий`} — от 5 категории до 2 категории.</b>
            У каждого свой уровень сопротивления, очки и финалы. Первый турнир не обязательно проигрышный.
          </div>
        </div>
      </section>

      <section className="sec clubs" id="clubs">
        <div className="wrap">
          <header className="sec-head" data-reveal>
            <div className="sec-num">04 / Клубы</div>
            <h2 className="sec-title display">Корты, где идёт <em>игра</em></h2>
            <div className="sec-aside">
              <p>Турниры лиги проходят на площадках клубов-организаторов.</p>
            </div>
          </header>

          <div className="clubs-grid">
            <div className="clubs-list" data-reveal>
              {data.clubs.map((club, index) => (
                <Link className="club-row" href={`/clubs/${club.slug}`} key={club.id}>
                  <span className="idx">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{formatClubName(club.name)}</h3>
                  <span className="city">{publicCity(club.city) || "Площадка лиги"}</span>
                  <span className="metric">Открыть клуб</span>
                </Link>
              ))}
              {data.clubs.length === 0 ? <p className="otla-empty">Клубы появятся после публикации организаторов.</p> : null}
            </div>
            <figure className="clubs-media" data-reveal data-delay="1">
              <OtlaImg src="/otla/img/balls.webp" alt="Теннисные мячи на синем корте" />
              <figcaption><b>{formatClubName(data.clubs[0]?.name) || "OTLA"}</b><span>{publicCity(data.clubs[0]?.city) || "сезон"}</span></figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="sec journal" id="journal">
        <div className="wrap">
          <header className="sec-head" data-reveal>
            <div className="sec-num">05 / Журнал</div>
            <h2 className="sec-title display">Истории <em>сезона</em></h2>
            <div className="sec-aside">
              <p>Итоги турниров, разборы матчей и заметки организаторов.</p>
            </div>
          </header>

          {news[0] ? (
            <div className="journal-grid">
              <Link className="journal-lead" href={`/news/${news[0].slug}`} data-reveal>
                <div className="ph">
                  <OtlaImg src={userMediaSrc(news[0].coverUrl)} alt="" />
                  <span className="tag tag-solid">{news[0].tag || "Журнал"}</span>
                </div>
                <h3>{news[0].title}</h3>
                <div className="meta"><span>{formatDate(news[0].publishedAt)}</span><span>{readingTimeLabel(news[0].readingTime)}</span></div>
              </Link>
              <div className="journal-side" data-reveal data-delay="1">
                {news.slice(1).map((post) => (
                  <Link className="journal-item" href={`/news/${post.slug}`} key={post.id}>
                    <div className="top"><b>{post.tag || "Лига"}</b><span>{formatDate(post.publishedAt)}</span></div>
                    <h3>{post.title}</h3>
                    {post.excerpt && post.excerpt.trim() !== post.title.trim() ? <p>{post.excerpt}</p> : null}
                  </Link>
                ))}
                <Link className="link-line" href="/news">Весь журнал <ArrowIcon /></Link>
              </div>
            </div>
          ) : (
            <p className="otla-empty">Публикаций пока нет.</p>
          )}
        </div>
      </section>

      <section className="cta">
        <div className="wrap cta-in" data-reveal>
          <div>
            <div className="cta-kicker">Сезон {CLUB.season} · Набор открыт</div>
            <h2 className="display">Выходите <br />на корт</h2>
          </div>
          <div className="cta-right">
            <p>Создайте профиль, подтвердите уровень игры у организатора и запишитесь на ближайший турнир.</p>
            <div className="cta-actions">
              <Link className="btn btn-dark" href="/register">Создать профиль <ArrowIcon /></Link>
              <Link className="btn btn-outline-dark" href="/about#join">Задать вопрос</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
