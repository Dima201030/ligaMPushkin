import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchSession } from "@/lib/api/auth";
import {
  formatTournamentCreatorLabel,
  tournamentOccupiedCount,
  tournamentWaitlistCount,
} from "@/lib/api/tournaments";
import { getTournamentPage } from "@/lib/data";
import { tournamentPath } from "@/lib/club/tenant";
import { CATEGORY_BY_SLUG, FORMAT_LABEL, STATUS_BY_VALUE, SURFACE_LABEL, TYPE_BY_VALUE, entryFeeForUnit, entryFeeUnitLabel } from "@/lib/domain";
import { formatClubName, formatDateTime, formatMoney, formatPublicCopy, plural, publicPlayerName, relativeDeadline } from "@/lib/utils";
import { uuidsEqual } from "@/lib/uuid";
import { TournamentMatchBoard } from "@/components/domain/TournamentMatchBoard";
import { TeamTournamentView } from "@/components/domain/TeamTournamentView";
import { TournamentPodium } from "@/components/domain/TournamentPodium";
import { RegistrationPanel } from "@/components/domain/RegistrationPanel";
import { OtlaPerson } from "@/components/otla/OtlaPerson";
import { userMediaSrc } from "@/lib/media";
import { dayNum, monthGenitive, tournamentCategoryLabel } from "@/components/otla/helpers";
import { ArrowIcon } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";
import { OtlaFitText } from "@/components/otla/OtlaFitText";

export async function TournamentDetailView({
  slug,
  clubSlug,
}: {
  slug: string;
  clubSlug?: string;
}) {
  const page = await getTournamentPage(slug, { clubSlug });
  if (!page) notFound();

  const { tournament, matches, draw, participants, similar } = page;
  const isPairs = ["doubles", "mixed"].includes(tournament.type);
  const session = await fetchSession();
  const user = session?.user ?? null;
  const myRegistration = user
    ? tournament.participants.find(
        (item) =>
          item.status !== "cancelled" &&
          (uuidsEqual(item.playerId, user.id) ||
            (item.partnerId ? uuidsEqual(item.partnerId, user.id) : false)),
      )
    : undefined;
  const registered = Boolean(myRegistration);
  const isEmailVerified = Boolean(session?.user.emailVerified);
  const isProfileVerified = session?.profile?.verificationStatus === "approved";
  const winners = tournament.winners ?? [];
  const filled = tournamentOccupiedCount({ ...tournament, participants });
  const free = Math.max(0, tournament.maxParticipants - filled);
  const waitlist = tournamentWaitlistCount({ ...tournament, participants });

  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">{dayNum(tournament.startsAt)}</span>
        <div className="wrap page-hero-in">
          <div>
            <div className="eyebrow">{tournamentCategoryLabel(tournament.title, tournament.category)} · {STATUS_BY_VALUE[tournament.status].label}</div>
            <OtlaFitText as="h1" className="display otla-tour-title" data-reveal="">{tournament.title}</OtlaFitText>
            <p className="muted" style={{ marginTop: 16 }}>
              {dayNum(tournament.startsAt)} {monthGenitive(tournament.startsAt)} · {formatClubName(tournament.clubName || tournament.venue.name)}
            </p>
          </div>
          <div className="hero-aside" data-reveal data-delay="1">
            <p>{TYPE_BY_VALUE[tournament.type].label}</p>
            <div className="facts">
              <span>
                {tournament.status === "completed" || tournament.status === "cancelled" ? (
                  <>
                    <b>{filled}</b>{" "}
                    {isPairs
                      ? plural(filled, "пара", "пары", "пар")
                      : plural(filled, "игрок", "игрока", "игроков")}
                  </>
                ) : (
                  <>
                    <b>{filled}</b> / {tournament.maxParticipants}{" "}
                    {isPairs
                      ? plural(tournament.maxParticipants, "пара", "пары", "пар")
                      : plural(tournament.maxParticipants, "игрок", "игрока", "игроков")}
                  </>
                )}
              </span>
              <span>{TYPE_BY_VALUE[tournament.type].label}</span>
              <span>{FORMAT_LABEL[tournament.format]}</span>
            </div>
          </div>
        </div>
      </section>

      {slug === "matchevaya-vstrecha-kaliningrad" ? (
        <div className="wrap">
          <p className="otla-note" role="status">
            Не все данные удалось восстановить по итогам встречи. Рейтинг
            начисляется только по зафиксированным сыгранным матчам.
          </p>
        </div>
      ) : null}

      <section className="sec">
        <div className="wrap otla-split otla-tour-layout">
          <div className="otla-stack otla-tour-main">
            {userMediaSrc(tournament.coverUrl) ? (
              <figure className="otla-cover is-upload">
                <OtlaImg src={userMediaSrc(tournament.coverUrl)} alt="" />
                <figcaption>
                  <b>{formatClubName(tournament.venue.name)}</b>
                  <span>{SURFACE_LABEL[tournament.surface]}</span>
                </figcaption>
              </figure>
            ) : (
              <figure className="otla-cover is-empty">
                <figcaption>
                  <b>{formatClubName(tournament.venue.name)}</b>
                  <span>{SURFACE_LABEL[tournament.surface]}</span>
                </figcaption>
              </figure>
            )}

            <div className="otla-panel">
              <div className="pblock-num">01 / О турнире</div>
              <h2 className="pblock-title">Регламент и условия</h2>
              <div className="otla-kv">
                <div><b>Категория</b><span>{tournamentCategoryLabel(tournament.title, tournament.category)}</span></div>
                <div><b>Покрытие</b><span>{SURFACE_LABEL[tournament.surface]} · {tournament.venue.courts} {plural(tournament.venue.courts, "корт", "корта", "кортов")}</span></div>
                <div><b>Взнос</b><span>{tournament.entryFee ? `${formatMoney(tournament.entryFee)} ${entryFeeUnitLabel(tournament.type)}` : "Бесплатно"}{isPairs && tournament.entryFee ? ` · пара ${formatMoney(entryFeeForUnit(tournament.entryFee, tournament.type))}` : ""}</span></div>
                {tournament.status === "completed" || tournament.status === "cancelled" ? null : (
                  <div><b>Свободно</b><span>{free > 0 ? `${free} ${isPairs ? plural(free, "пара", "пары", "пар") : plural(free, "место", "места", "мест")}` : "мест нет"}</span></div>
                )}
                <div><b>Регистрация</b><span>{formatDateTime(tournament.registrationOpensAt)} — {formatDateTime(tournament.registrationClosesAt)}</span></div>
                {tournament.status === "completed" || tournament.status === "cancelled" ? null : (
                  <div><b>Дедлайн</b><span>{relativeDeadline(tournament.registrationClosesAt)}</span></div>
                )}
                {tournament.status === "completed" || tournament.status === "cancelled" || waitlist <= 0 ? null : (
                  <div><b>Лист ожидания</b><span>{waitlist}</span></div>
                )}
                {tournament.clubName && formatClubName(tournament.clubName) !== formatClubName(tournament.venue.name) ? (
                  <div><b>Клуб</b><span>{formatClubName(tournament.clubName)}</span></div>
                ) : null}
                {formatTournamentCreatorLabel(tournament.createdBy) ? <div><b>Создатель</b><span>{formatTournamentCreatorLabel(tournament.createdBy)}</span></div> : null}
              </div>
              {tournament.description ? <p className="otla-prose" style={{ marginTop: 24 }}>{formatPublicCopy(tournament.description)}</p> : null}
              {tournament.regulations ? <p className="otla-prose" style={{ marginTop: 24 }}>{formatPublicCopy(tournament.regulations)}</p> : null}
            </div>

            {winners.length > 0 && (
              <TournamentPodium
                entries={winners.map((winner) => ({
                  place: winner.place as 1 | 2 | 3 | 4,
                  players: winner.playerIds
                    .map((id) => participants.find((item) => uuidsEqual(item.playerId, id))?.player)
                    .filter(Boolean)
                    .map((player) => ({
                      name: publicPlayerName(player!),
                      slug: player!.slug,
                    })),
                }))}
              />
            )}

            {tournament.images?.some((image) => userMediaSrc(image.url)) && (
              <div className="otla-panel">
                <h2 className="pblock-title">Галерея</h2>
                <div className="otla-gallery is-upload">
                  {tournament.images
                    .filter((image) => userMediaSrc(image.url))
                    .map((image) => (
                      <OtlaImg key={image.id} src={userMediaSrc(image.url)} alt="" />
                    ))}
                </div>
              </div>
            )}

            {tournament.type === "teams" ? (
              <TeamTournamentView
                slug={tournament.slug}
                clubSlug={clubSlug ?? tournament.clubSlug}
                tournamentStatus={tournament.status}
              />
            ) : null}
          </div>

          {tournament.type === "teams" ? null : (
            <div className="otla-tour-draw">
              <TournamentMatchBoard
                slug={tournament.slug}
                clubSlug={clubSlug ?? tournament.clubSlug}
                initialMatches={matches}
                initialDraw={draw}
                format={tournament.format}
                tournamentStatus={tournament.status}
              />
            </div>
          )}

          {tournament.type === "teams" ? null : (
            <div className="otla-panel otla-tour-people">
              <h2 className="pblock-title">Участники · {participants.length}</h2>
              {participants.map((registration) => {
                const player = registration.player;
                if (!player) return null;
                return (
                  <div key={`${registration.playerId}-${registration.partnerId ?? ""}`} className="match-row">
                    <span className="match-mark">{registration.seed ?? "—"}</span>
                    <div className="match-info otla-pair">
                      <OtlaPerson
                        firstName={player.firstName}
                        lastName={player.lastName}
                        slug={player.slug}
                        category={player.category}
                      />
                      {registration.partner ? (
                        <OtlaPerson
                          firstName={registration.partner.firstName}
                          lastName={registration.partner.lastName}
                          slug={registration.partner.slug}
                          category={registration.partner.category}
                        />
                      ) : registration.lookingForPartner ? (
                        <span className="otla-person-cat">Ищу партнёра</span>
                      ) : null}
                    </div>
                    <div className="match-score">
                      {registration.status === "confirmed" ? "Подтверждён" : registration.status === "pending" ? "На проверке" : "Лист ожидания"}
                    </div>
                  </div>
                );
              })}
              {participants.length === 0 ? <p className="otla-empty">Заявки появятся после открытия регистрации.</p> : null}
            </div>
          )}

          <div className="otla-stack otla-tour-side">
            <RegistrationPanel
              tournament={tournament}
              initiallyRegistered={registered}
              initialStatus={myRegistration?.status}
              isAuthenticated={Boolean(user)}
              isApproved={user?.status === "approved"}
              isEmailVerified={isEmailVerified}
              isProfileVerified={isProfileVerified}
              currentPlayerId={user?.id}
            />
            <div className="otla-panel">
              <p className="eyebrow eyebrow--plain">Площадка</p>
              <p style={{ marginTop: 12 }}>{formatClubName(tournament.venue.name)}</p>
              <p className="muted">{tournament.venue.address}</p>
              <Link className="link-line" href="/contacts" style={{ marginTop: 18 }}>Связаться с организатором <ArrowIcon /></Link>
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <div className="wrap" style={{ marginTop: 48 }}>
            <div className="sec-head">
              <h2 className="sec-title display">Похожие <em>турниры</em></h2>
              <Link className="link-line" href="/tournaments">Все турниры <ArrowIcon /></Link>
            </div>
            <ol className="cal-list">
              {similar.map((item) => (
                <li key={item.id}>
                  <Link className="cal-row" href={tournamentPath(item.clubSlug, item.slug)}>
                    <div className="cal-date"><b>{dayNum(item.startsAt)}</b><span>{monthGenitive(item.startsAt)}</span></div>
                    <div className="cal-info">
                      <span className="tag">{tournamentCategoryLabel(item.title, item.category)}</span>
                      <span className="cal-name">{item.title}</span>
                      <span className="cal-meta">{formatClubName(item.clubName)} · {TYPE_BY_VALUE[item.type].label}</span>
                    </div>
                    <div className="cal-side"><span className="cal-arr"><ArrowIcon /></span></div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </>
  );
}
