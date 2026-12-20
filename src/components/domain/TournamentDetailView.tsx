import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  Clock,
  MapPin,
  Users,
} from "lucide-react";
import { fetchSession } from "@/lib/api/auth";
import {
  formatTournamentCreatorLabel,
  tournamentOccupiedCount,
  tournamentWaitlistCount,
} from "@/lib/api/tournaments";
import { getTournamentPage } from "@/lib/data";
import { tournamentPath } from "@/lib/club/tenant";
import { CATEGORY_BY_SLUG, FORMAT_LABEL, SURFACE_LABEL, TYPE_BY_VALUE, entryFeeForUnit, entryFeeUnitLabel } from "@/lib/domain";
import { cn, formatDateTime, formatMoney, plural, relativeDeadline } from "@/lib/utils";
import { uuidsEqual } from "@/lib/uuid";
import { CategoryBadge, CategoryText, StatusPill } from "@/components/ui/Badges";
import { TournamentMatchBoard } from "@/components/domain/TournamentMatchBoard";
import { TeamTournamentView } from "@/components/domain/TeamTournamentView";
import { TournamentPodium } from "@/components/domain/TournamentPodium";
import { RegistrationPanel } from "@/components/domain/RegistrationPanel";
import { PlayerMiniPair } from "@/components/domain/PlayerMini";

export async function TournamentDetailView({
  slug,
  clubSlug,
}: {
  slug: string;
  clubSlug?: string;
}) {
  const page = await getTournamentPage(slug, { clubSlug });
  if (!page) notFound();

  const { tournament, matches, participants, similar } = page;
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
  const daysLeft = Math.ceil(
    (new Date(tournament.registrationClosesAt).getTime() - Date.now()) / 86_400_000,
  );
  const deadlineTone =
    daysLeft < 0 ? "text-ink-muted" : daysLeft <= 1 ? "text-negative" : daysLeft <= 5 ? "text-warning" : "text-ink";
  const spotsTone = free <= 0 ? "text-negative" : free <= 4 ? "text-warning" : "text-positive";

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-white">
        <div className="absolute inset-0 opacity-45 cover-image">
          {tournament.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tournament.coverUrl} alt="" className="size-full object-cover" />
          ) : (
            <div className="size-full court-pattern-static" aria-hidden="true" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/50" aria-hidden="true" />
        <div className="page-shell relative py-10 md:py-14">
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs text-white/45">
            <Link href="/" className="hover:text-white">Главная</Link>
            <span>/</span>
            <Link href="/tournaments" className="hover:text-white">Турниры</Link>
            <span>/</span>
            <span className="text-white/75">{tournament.title}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="badge border-white/35 text-white/85">{TYPE_BY_VALUE[tournament.type].label}</span>
            <CategoryBadge category={tournament.category} tone="dark" />
            <span className="badge border-white/35 text-white/85">{SURFACE_LABEL[tournament.surface]}</span>
            <StatusPill status={tournament.status} tone="dark" />
          </div>

          <h1 className="mt-4 max-w-[24ch] text-white">{tournament.title}</h1>
          {tournament.clubName ? (
            <p className="mt-3 text-sm text-white/55">Организатор: {tournament.clubName}</p>
          ) : null}
          {formatTournamentCreatorLabel(tournament.createdBy) ? (
            <p className={`${tournament.clubName ? "mt-1" : "mt-3"} text-sm text-white/55`}>
              Создатель: {formatTournamentCreatorLabel(tournament.createdBy)}
            </p>
          ) : null}

          <div className="mt-6 grid max-w-4xl gap-4 text-sm text-white/70 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-start gap-2.5">
              <CalendarDays className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden="true" />
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.1em] text-white/40">Дата</p>
                <p className="mt-1 font-semibold text-white">{formatDateTime(tournament.startsAt)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden="true" />
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.1em] text-white/40">Место</p>
                <p className="mt-1 font-semibold text-white">{tournament.venue.name}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden="true" />
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.1em] text-white/40">Участники</p>
                <p className="mt-1 font-semibold text-white">
                  {filled} / {tournament.maxParticipants}{" "}
                  {isPairs ? "пар" : "игроков"}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden="true" />
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.1em] text-white/40">Формат</p>
                <p className="mt-1 font-semibold text-white">{FORMAT_LABEL[tournament.format]}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {slug === "matchevaya-vstrecha-kaliningrad" ? (
        <div className="page-shell pt-6">
          <p
            role="status"
            className="border border-warning/40 bg-warning-soft px-4 py-3 text-sm text-ink"
          >
            Не все данные удалось восстановить по итогам встречи. Рейтинг
            начисляется только по зафиксированным сыгранным матчам.
          </p>
        </div>
      ) : null}

      <div className="page-shell section">
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-6">
            <section className="card p-5 md:p-7">
              <h2 className="text-xl">О турнире</h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-soft">{tournament.description}</p>

              <div className="mt-6 grid gap-4 border-t border-divider pt-5 sm:grid-cols-2">
                <div>
                  <p className="stat-label">Категория</p>
                  <p className="mt-1.5 text-sm font-semibold"><CategoryText category={tournament.category} /></p>
                  <p className="mt-1 text-xs text-ink-muted">{CATEGORY_BY_SLUG[tournament.category].note}</p>
                </div>
                <div>
                  <p className="stat-label">Покрытие</p>
                  <p className="mt-1.5 text-sm font-semibold">{SURFACE_LABEL[tournament.surface]}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {tournament.venue.courts} {plural(tournament.venue.courts, "корт", "корта", "кортов")} на площадке
                  </p>
                </div>
                <div>
                  <p className="stat-label">Взнос</p>
                  <p className="mt-1.5 text-sm font-semibold">
                    {tournament.entryFee
                      ? `${formatMoney(tournament.entryFee)} ${entryFeeUnitLabel(tournament.type)}`
                      : "Бесплатно"}
                  </p>
                  {isPairs && tournament.entryFee ? (
                    <p className="mt-1 text-xs text-ink-muted">
                      пара — {formatMoney(entryFeeForUnit(tournament.entryFee, tournament.type))}
                    </p>
                  ) : null}
                </div>
                <div>
                  <p className="stat-label">Свободно</p>
                  <p className={cn("mt-1.5 text-sm font-semibold", spotsTone)}>
                    {free > 0
                      ? `${free} ${
                          isPairs
                            ? plural(free, "пара", "пары", "пар")
                            : plural(free, "место", "места", "мест")
                        }`
                      : "мест нет"}
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">из {tournament.maxParticipants}</p>
                </div>
                <div>
                  <p className="stat-label">Открытие регистрации</p>
                  <p className="mt-1.5 text-sm font-semibold">{formatDateTime(tournament.registrationOpensAt)}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {tournament.status === "registration_soon"
                      ? "Скоро откроется регистрация"
                      : "Запись открывается с этой даты"}
                  </p>
                </div>
                <div>
                  <p className="stat-label">Дедлайн регистрации</p>
                  <p className={cn("mt-1.5 text-sm font-semibold", deadlineTone)}>{formatDateTime(tournament.registrationClosesAt)}</p>
                  <p className={cn("mt-1 text-xs font-medium", deadlineTone)}>{relativeDeadline(tournament.registrationClosesAt)}</p>
                </div>
                <div>
                  <p className="stat-label">Лист ожидания</p>
                  <p className="mt-1.5 text-sm font-semibold">{waitlist}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {waitlist > 0 ? "заявки ждут свободное место" : "очередь пуста"}
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-line pt-5">
                <p className="text-[0.6rem] uppercase tracking-[0.14em] text-ink-muted">Регламент</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{tournament.regulations}</p>
              </div>
            </section>

            {winners.length > 0 && (
              <TournamentPodium
                entries={winners.map((winner) => ({
                  place: winner.place as 1 | 2 | 3 | 4,
                  players: winner.playerIds
                    .map((id) => participants.find((item) => uuidsEqual(item.playerId, id))?.player)
                    .filter(Boolean)
                    .map((player) => ({
                      name: `${player!.firstName} ${player!.lastName}`,
                      slug: player!.slug,
                    })),
                }))}
              />
            )}

            {tournament.images && tournament.images.length > 0 && (
              <section className="card overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-6">
                  <h2 className="text-lg">Галерея</h2>
                  <span className="text-xs font-medium text-ink-muted">
                    {tournament.images.length} фото
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 sm:grid-cols-3">
                  {tournament.images.map((image) => (
                    <a
                      key={image.id}
                      href={image.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group relative aspect-[4/3] overflow-hidden bg-navy/5"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={image.url}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </a>
                  ))}
                </div>
              </section>
            )}

            {tournament.type === "teams" ? (
              <TeamTournamentView
                slug={tournament.slug}
                clubSlug={clubSlug ?? tournament.clubSlug}
                tournamentStatus={tournament.status}
              />
            ) : (
              <TournamentMatchBoard
                slug={tournament.slug}
                clubSlug={clubSlug ?? tournament.clubSlug}
                initialMatches={matches}
                tournamentStatus={tournament.status}
              />
            )}

            {tournament.type === "teams" ? null : (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-6">
                <h2 className="text-lg">Участники</h2>
                <span className="text-xs font-medium text-ink-muted">
                  {participants.length} {isPairs ? "заявок" : "игроков"}
                </span>
              </div>
              <div className="divide-y divide-divider">
                {participants.map((registration) => {
                  const player = registration.player;
                  if (!player) return null;
                  const partner = registration.partner;
                  return (
                    <div
                      key={`${registration.playerId}-${registration.partnerId ?? ""}`}
                      className="registrant-join flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-3 md:px-6"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span className="w-6 shrink-0 pt-0.5 text-xs font-bold tabular-nums text-ink-faint">
                          {registration.seed ?? "—"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <PlayerMiniPair
                            player={{
                              id: player.id,
                              firstName: player.firstName,
                              lastName: player.lastName,
                              slug: player.slug,
                              category: player.category,
                              rating: player.rating,
                            }}
                            partner={
                              partner
                                ? {
                                    id: partner.id,
                                    firstName: partner.firstName,
                                    lastName: partner.lastName,
                                    slug: partner.slug,
                                    category: partner.category,
                                    rating: partner.rating,
                                  }
                                : null
                            }
                            lookingForPartner={registration.lookingForPartner}
                            showRating
                          />
                        </div>
                      </div>
                      <span
                        className={cn(
                          "badge self-start sm:self-auto",
                          registration.status === "confirmed" && "badge-positive",
                          registration.status === "pending" && "badge-warning",
                          registration.status === "waitlist" && "badge-neutral",
                        )}
                      >
                        {registration.status === "confirmed"
                          ? "Подтверждён"
                          : registration.status === "pending"
                            ? "На проверке"
                            : "Лист ожидания"}
                      </span>
                    </div>
                  );
                })}
              </div>
              {participants.length === 0 && (
                <div className="px-6 py-10 text-center text-sm text-ink-muted">
                  Заявки появятся после открытия регистрации.
                </div>
              )}
            </section>
            )}
          </div>

          <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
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

            <div className="card p-5">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-ink-faint">Площадка</p>
              <p className="mt-2 text-sm font-semibold">{tournament.venue.name}</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{tournament.venue.address}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-divider pt-4 text-xs">
                <div>
                  <p className="text-ink-faint">Кортов</p>
                  <p className="mt-0.5 font-bold text-ink">{tournament.venue.courts}</p>
                </div>
                <div>
                  <p className="text-ink-faint">Покрытие</p>
                  <p className="mt-0.5 font-bold text-ink">{SURFACE_LABEL[tournament.venue.surface]}</p>
                </div>
              </div>
              <Link href="/contacts" className="link-arrow mt-4">
                Связаться с организатором
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="card p-5">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.1em] text-ink-faint">Полезно знать</p>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-soft">
                <li>• Приходите за 20 минут до начала матча.</li>
                <li>• Форма и обувь — по покрытию корта.</li>
                <li>• Мячи предоставляет организатор.</li>
                <li>• Отмена регистрации — до дедлайна.</li>
              </ul>
              <div className="mt-4 flex items-center justify-between border-t border-divider pt-4 text-xs text-ink-muted">
                <span>Вопросы</span>
                <Link className="font-semibold text-accent" href="/contacts">
                  Контакты
                </Link>
              </div>
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <section className="mt-12 border-t border-line pt-8">
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 className="text-xl">Похожие турниры</h2>
              <Link href="/tournaments" className="link-arrow">Все турниры</Link>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {similar.map((item) => (
                <Link
                  key={item.id}
                  href={tournamentPath(item.clubSlug, item.slug)}
                  className="card-flat group p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusPill status={item.status} />
                    <CategoryBadge category={item.category} />
                  </div>
                  <p className="mt-3 text-sm font-semibold group-hover:text-accent">{item.title}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {item.clubName ? `${item.clubName} · ` : ""}
                    {TYPE_BY_VALUE[item.type].label} · {FORMAT_LABEL[item.format]}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
