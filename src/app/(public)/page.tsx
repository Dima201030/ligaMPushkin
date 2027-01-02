import Link from "next/link";
import { getHomeData, loadPublicCategories } from "@/lib/data";
import { tournamentPath } from "@/lib/club/tenant";
import { SeasonYear } from "@/components/SeasonYear";
import { TournamentLivePhoto } from "@/components/TournamentLivePhoto";
import { userMediaSrc } from "@/lib/media";
import { mockPhoto } from "@/components/otla/icons";
import { formatClubName, plural, pluralizeClubs, pluralizeTournaments, publicCity } from "@/lib/utils";
import { OtlaRatingBoard } from "@/components/otla/OtlaRatingBoard";
import { OtlaNewsFeed } from "@/components/otla/OtlaNewsFeed";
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
  hasUploadedCover,
  typeLabel,
} from "@/components/otla/helpers";
import { ArrowIcon } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";

export default async function HomePage() {
  const [data, categories] = await Promise.all([getHomeData(), loadPublicCategories()]);
  const listing = data.upcoming.length > 0 ? data.upcoming : data.recent;
  const featured = listing[0] ?? data.heroTournament;
  const rest = listing.slice(1);
  const next = data.upcoming[0] ?? listing[0] ?? data.heroTournament;
  const nextDates = next
    ? (() => {
        const startDay = Number(dayNum(next.startsAt));
        const startMonth = monthGenitive(next.startsAt);
        if (!next.endsAt) return `${startDay} ${startMonth}`;
        const endDay = Number(dayNum(next.endsAt));
        const endMonth = monthGenitive(next.endsAt);
        if (startDay === endDay && startMonth === endMonth) return `${startDay} ${startMonth}`;
        if (startMonth === endMonth) return `${startDay}–${endDay} ${startMonth}`;
        return `${startDay} ${startMonth} – ${endDay} ${endMonth}`;
      })()
    : "";
  const tickerItems = [
    ...listing.slice(0, 6).map((item) => ({
      title: item.title,
      meta: [
        `${dayNum(item.startsAt)} ${monthGenitive(item.startsAt)}`,
        tournamentCategoryLabel(item.title, item.category),
        clubLabel(item),
        item.status === "completed" ? "завершён" : item.status === "cancelled" ? "отменён" : "",
      ].filter(Boolean).join(" · "),
    })),
    {
      title: <>Сезон <SeasonYear /></>,
      meta: `${pluralizeTournaments(data.stats.tournaments)} · ${pluralizeClubs(data.stats.clubs)}`,
    },
  ];
  const rankRows = toRankRows(data.top);
  const feed = data.feed;

  return (
    <>
      <section className="hero">
        <div className="hero-ghost" aria-hidden="true">OTLA</div>
        <div className="hero-arc" aria-hidden="true" />
        <div className="wrap hero-in">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="ball-dot" />
              <span>Open Tennis League Association</span>
              <i />
              <span>Сезон <SeasonYear /></span>
            </div>
            <h1 className="display hero-title">
              <span className="row">Сезон открыт</span>
            </h1>
            <p className="hero-sub">Открытая лига взрослого любительского тенниса. Честный рейтинг и сетки, где всё понятно без переписок.</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/tournaments">Найти турнир <ArrowIcon /></Link>
              <Link className="btn hero-btn-ghost" href="/rating">Рейтинг игроков</Link>
            </div>
            <dl className="hero-live">
              <div>
                <dt>{data.stats.players}</dt>
                <dd>{plural(data.stats.players, "игрок", "игрока", "игроков")}</dd>
              </div>
              <div>
                <dt>{data.stats.tournaments}</dt>
                <dd>{plural(data.stats.tournaments, "турнир", "турнира", "турниров")}</dd>
              </div>
              <div>
                <dt>{data.stats.clubs}</dt>
                <dd>{plural(data.stats.clubs, "клуб", "клуба", "клубов")}</dd>
              </div>
            </dl>
          </div>
          <div className="hero-stage">
            <figure className="hero-media hero-shot hero-shot--main">
              <OtlaImg src="/otla/img/serve-duo.webp" alt="Игрок подаёт на синем корте" fetchPriority="high" />
              {next ? (
                <Link className="hero-chip" href={tournamentPath(next.clubSlug, next.slug)}>
                  <span className="hero-chip-mark" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M8 4h8v3a4 4 0 0 1-8 0V4Z" /><path d="M8 5H5a3 3 0 0 0 3 5" /><path d="M16 5h3a3 3 0 0 1-3 5" /><path d="M12 11v3" /><path d="M9 20h6" /><path d="M10 17h4v3h-4z" /></svg>
                  </span>
                  <span>
                    <b>{next.title}</b>
                    <small>{nextDates}</small>
                  </span>
                </Link>
              ) : null}
            </figure>
          </div>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[...tickerItems, ...tickerItems].map((item, index) => (
            <span className="ticker-item" key={`${item.meta}-${index}`}>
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
              <article className="feat" data-reveal data-switch={`tournament:${featured.id}`}>
                <Link className={`feat-media${hasUploadedCover(featured.coverUrl) ? " is-upload" : ""}`} href={tournamentPath(featured.clubSlug, featured.slug)} aria-label={`${featured.title} — открыть турнир`}>
                  <TournamentLivePhoto tournamentId={featured.id} src={userMediaSrc(featured.coverUrl)} fallback={mockPhoto(0)} alt="" />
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
                {rest.map((item, index) => (
                  <li key={item.id} data-switch={`tournament:${item.id}`}>
                    <Link className="cal-row" href={tournamentPath(item.clubSlug, item.slug)}>
                      <span className={`cal-thumb${hasUploadedCover(item.coverUrl) ? " is-upload" : ""}`}>
                        <TournamentLivePhoto tournamentId={item.id} src={userMediaSrc(item.coverUrl)} fallback={mockPhoto(index + 1)} alt="" />
                      </span>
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
                <p>Каждый результат попадает в рейтинг: очки за 52 недели и Elo для посева в сетке.</p>
              </div>
              <div className="season-note">
                <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="16" cy="16" r="12" stroke="#4fd9ff" /><path d="M8 9c5 3 5 11 0 14M24 9c-5 3-5 11 0 14" stroke="#4fd9ff" /></svg>
                <span>Рейтинг обновляется после каждого завершённого турнира. Посев в сетке — по Elo.</span>
              </div>
            </div>

            <figure className="season-photo" data-reveal data-delay="1">
              <OtlaImg src="/otla/img/clay-aerial-duo.webp" alt="Корт сверху: игроки на двух площадках" />
              <figcaption><b>Аэросъёмка · корты</b><span>OTLA · <SeasonYear /></span></figcaption>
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
              <Link className="link-line" href="/clubs">Все клубы <ArrowIcon /></Link>
            </div>
          </header>

          {data.clubs.length === 0 ? (
            <p className="otla-empty">Клубы появятся после публикации организаторов.</p>
          ) : (
            <div className="club-shots">
              {data.clubs.map((club, index) => (
                <Link
                  className={`club-shot club-shot--${(index % 3) + 1}`}
                  href={`/clubs/${club.slug}`}
                  key={club.id}
                  data-reveal
                  data-switch={`club:${club.id}`}
                >
                  <span className="club-shot-photo">
                    <OtlaImg src={mockPhoto(index)} alt="" />
                  </span>
                  <span className="club-shot-copy">
                    <b>{formatClubName(club.name)}</b>
                    <span>{publicCity(club.city) || "Площадка лиги"}</span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="sec journal" id="journal">
        <div className="wrap">
          <header className="sec-head" data-reveal>
            <div className="sec-num">05 / Новости</div>
            <h2 className="sec-title display">Лента <em>недели</em></h2>
            <div className="sec-aside">
              <p>Новости лиги, предстоящие турниры и сыгранные матчи. Лента собирается из опубликованных материалов.</p>
              <Link className="link-line" href="/news">Все новости <ArrowIcon /></Link>
            </div>
          </header>

          <div data-reveal>
            <OtlaNewsFeed items={feed.items} />
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="wrap cta-in" data-reveal>
          <div>
            <div className="cta-kicker">Сезон <SeasonYear /> · Набор открыт</div>
            <h2 className="display">Выходите <br />на корт</h2>
          </div>
          <div className="cta-right">
            <p>Создайте профиль, подтвердите уровень игры у организатора и запишитесь на ближайший турнир.</p>
            <div className="cta-actions">
              <Link className="btn btn-dark" href="/register">Создать профиль <ArrowIcon /></Link>
              <Link className="btn btn-outline-dark" href="/about#join">Задать вопрос</Link>
            </div>
          </div>
          <figure className="cta-shot">
            <OtlaImg src="/otla/img/racket.webp" alt="" />
          </figure>
        </div>
      </section>
    </>
  );
}
