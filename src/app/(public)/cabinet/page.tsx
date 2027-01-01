import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCabinetData } from "@/lib/data";
import { canAccessOrganizer } from "@/lib/api/auth";
import { fetchClubs } from "@/lib/api/clubs";
import { CATEGORY_BY_SLUG, CLUB } from "@/lib/domain";
import { SeasonYear } from "@/components/SeasonYear";
import { formatDate, formatNumber, formatRating, publicPlayerName, winRate } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { CategoryBadge } from "@/components/ui/Badges";
import { OtlaMatchList } from "@/components/otla/OtlaMatchList";
import {
  CabinetLogout,
  MyRegistrations,
  NotificationSettings,
  ProfileSettingsForm,
  RatingHistoryTable,
} from "@/components/domain/CabinetPanels";
import { DeleteAccountPanel } from "@/components/domain/DeleteAccountPanel";
import { CabinetHeroBio, CabinetHeroCity } from "@/components/domain/CabinetHeroMeta";
import { ResetTipsButton, Tip } from "@/components/tips/TipKit";
import { DEFAULT_NOTIFICATION_PREFS } from "@/lib/api/auth";
import { categoryName } from "@/components/otla/helpers";
import { ArrowIcon } from "@/components/otla/icons";

export const metadata: Metadata = {
  title: "Личный кабинет",
  description: `Заявки на турниры, матчи, рейтинг и настройки игрока на платформе ${CLUB.productName}.`,
};

const NAV = [
  { href: "#overview", label: "Обзор" },
  { href: "#registrations", label: "Мои заявки" },
  { href: "#matches", label: "Матчи" },
  { href: "#rating", label: "Рейтинг" },
  { href: "#settings", label: "Настройки" },
];

export default async function CabinetPage() {
  const data = await getCabinetData();
  if (!data.session) {
    redirect("/login?next=/cabinet");
  }

  const { player, registrations, matches, upcoming, ranking, history, session } = data;
  const clubs = await fetchClubs({ absolute: true }).catch(() => []);
  const clubNames = clubs.map((club) => club.name).filter(Boolean);

  if (!player) {
    return (
      <>
        <section className="page-hero">
          <div className="wrap page-hero-in">
            <h1 className="display">{session.user.firstName} {session.user.lastName}</h1>
            <div className="hero-aside">
              <p>Профиль игрока ещё не создан. Обратитесь к организатору.</p>
              <Link className="link-line" href="/contacts">Контакты <ArrowIcon /></Link>
              <div style={{ marginTop: 24 }}>
                <CabinetLogout />
              </div>
            </div>
          </div>
        </section>
      </>
    );
  }

  const category = CATEGORY_BY_SLUG[player.category];
  const rate = winRate(player.wins, player.losses);
  const results = matches.filter((match) => match.status === "completed" || match.status === "walkover").slice(0, 4);
  const cabinetRegs = registrations.map((item) => ({
    id: item.id,
    slug: item.tournamentSlug,
    title: item.tournamentTitle,
    startsAt: item.tournamentStartsAt,
    status: item.status,
    partner: item.partnerName,
    partnerCard: item.partner,
    fee: item.tournamentEntryFee,
  }));

  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-in">
          <div>
            <div className="eyebrow">
              Личный кабинет · сезон <SeasonYear />
              {session.user.status === "approved" ? " · профиль подтверждён" : ` · ${session.user.status}`}
            </div>
            <h1 className="display">{publicPlayerName(player)}</h1>
            <div className="player-tags" style={{ marginTop: 18 }}>
              <span className="tag tag-solid">{categoryName(player.category)}</span>
              <CabinetHeroCity city={player.city} />
            </div>
          </div>
          <div className="hero-aside">
            <CabinetHeroBio
              bio={player.bio}
              fallback={category?.note || `Профиль игрока на платформе ${CLUB.productName}.`}
            />
            <div className="facts">
              <span><b>{formatRating(player.rating)}</b> рейтинг</span>
              <span><b>{formatNumber(player.points)}</b> очков</span>
              <span><b>{ranking?.position ? String(ranking.position).padStart(2, "0") : "—"}</b> место</span>
            </div>
            {canAccessOrganizer(session) ? (
              <Link className="link-line" href="/organizer">Кабинет организатора <ArrowIcon /></Link>
            ) : null}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap otla-stack">
          <nav className="cat-filters" aria-label="Разделы кабинета">
            {NAV.map((item) => (
              <a key={item.href} href={item.href}>{item.label}</a>
            ))}
          </nav>

          <section id="overview" className="otla-split">
            <div>
              <h2 className="pblock-title">Ближайшие матчи</h2>
              {upcoming.length === 0 ? (
                <p className="otla-empty">Запланированных матчей нет.</p>
              ) : (
                <div className="otla-panel">
                  <OtlaMatchList matches={upcoming.slice(0, 4)} />
                </div>
              )}
            </div>
            <div className="otla-kv">
              <div><b>Побед</b><span>{player.wins}</span></div>
              <div><b>Поражений</b><span>{player.losses}</span></div>
              <div><b>Винрейт</b><span>{rate}%</span></div>
              <div><b>Заявок</b><span>{cabinetRegs.length}</span></div>
            </div>
          </section>

          <section id="registrations">
            <div className="sec-head">
              <h2 className="sec-title display">Мои <em>заявки</em></h2>
              <Link className="link-line" href="/tournaments">К турнирам <ArrowIcon /></Link>
            </div>
            <Tip id="cabinet-registrations" title="Статусы заявок" className="mb-4">
              «Ожидает» — организатор ещё проверяет заявку, «Подтверждена» — место
              закреплено. Отменить запись можно до старта турнира, место вернётся в список.
            </Tip>
            {cabinetRegs.length === 0 ? (
              <p className="otla-empty">Заявок пока нет.</p>
            ) : (
              <div className="otla-panel">
                <MyRegistrations items={cabinetRegs} />
              </div>
            )}
          </section>

          <section id="matches">
            <h2 className="pblock-title">Недавние результаты</h2>
            {results.length === 0 ? (
              <p className="otla-empty">Сыгранных матчей пока нет.</p>
            ) : (
              <div className="otla-panel">
                <OtlaMatchList matches={results} />
              </div>
            )}
          </section>

          <section id="rating" className="otla-split">
            <div>
              <h2 className="pblock-title">История рейтинга</h2>
              {history.length === 0 ? (
                <p className="otla-empty">История начислений пуста.</p>
              ) : (
                <div className="otla-panel otla-table-wrap">
                  <RatingHistoryTable rows={history} />
                </div>
              )}
            </div>
            <div className="otla-panel">
              <div className="eyebrow eyebrow--plain">Сезон <SeasonYear /></div>
              <p className="display" style={{ marginTop: 16, fontSize: "1.4rem" }}>
                {ranking?.position
                  ? `Сейчас ${ranking.position}-е место в общем зачёте`
                  : "Место в рейтинге появится после первого турнира"}
              </p>
              <p className="otla-prose" style={{ marginTop: 12 }}>
                Обновлено {history[0] ? formatDate(history[0].date) : "после последнего матча"}.
              </p>
              <Link className="btn btn-primary" href="/rating" style={{ marginTop: 24 }}>
                Открыть рейтинг <ArrowIcon />
              </Link>
            </div>
          </section>

          <section id="settings" className="otla-split">
            <div className="otla-panel">
              <div className="player-tags" style={{ marginBottom: 16 }}>
                <Avatar
                  firstName={player.firstName}
                  lastName={player.lastName}
                  src={player.avatarUrl}
                  size="lg"
                  tone="navy"
                />
                <CategoryBadge category={player.category} publicNames />
              </div>
              <ProfileSettingsForm
                email={session.user.email}
                firstName={player.firstName}
                lastName={player.lastName}
                phone={session.user.phone || ""}
                city={player.city}
                bio={player.bio}
                favoriteClub={player.favoriteClub || ""}
                playingStyle={player.playingStyle || ""}
                category={player.category}
                clubNames={clubNames}
              />
            </div>
            <div className="otla-panel">
              <NotificationSettings initial={session.notifications ?? DEFAULT_NOTIFICATION_PREFS} />
            </div>
          </section>

          <div className="otla-note">
            <p>Подсказки интерфейса сохраняются в этом браузере и больше не повторяются.</p>
            <ResetTipsButton />
          </div>

          <section className="otla-panel own-profile-logout">
            <h2 className="pblock-title">Выход</h2>
            <p className="otla-prose">Сессия закроется на этом устройстве.</p>
            <CabinetLogout />
          </section>

          <section>
            <DeleteAccountPanel />
          </section>
        </div>
      </section>
    </>
  );
}
