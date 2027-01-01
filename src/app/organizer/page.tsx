import Link from "next/link";
import { getOrganizerDashboard } from "@/lib/data";
import { tournamentOccupiedCount } from "@/lib/api/tournaments";
import { STATUS_BY_VALUE } from "@/lib/domain";
import { formatDate, formatDateShort, formatTime, plural } from "@/lib/utils";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { hasCapability } from "@/lib/api/auth";
import { requireOrganizerSession } from "@/lib/organizer-access";
import { listOrganizerApplications } from "@/lib/api/auth";
import type { Match, MatchSide } from "@/lib/types";
import { OwnerElementSwitch } from "@/components/organizer/OwnerElementSwitch";
import { Switchable } from "@/components/organizer/Switchable";

function sideName(side: MatchSide) {
  const names = (side.players ?? [])
    .map((player) => `${player.lastName ?? ""} ${player.firstName ?? ""}`.trim())
    .filter(Boolean);
  return names.join(" / ") || side.label || "Участник";
}

function lastSet(match: Match) {
  const sets = match.scoreSets ?? [];
  return sets[sets.length - 1];
}

function statusPill(status: string) {
  if (status === "live") return "pill pill--live";
  if (status === "registration_open" || status === "registration_soon") return "pill pill--open";
  if (status === "draft") return "pill pill--draft";
  if (status === "completed") return "pill pill--done";
  return "pill pill--muted";
}

export default async function OrganizerDashboardPage() {
  const session = await requireOrganizerSession();
  const canApplications = hasCapability(session, "applications");
  const canCreate = hasCapability(session, "tournaments");
  const data = await getOrganizerDashboard();
  const applications = canApplications ? await listOrganizerApplications().catch(() => []) : [];
  const pendingApps = applications.filter((item) => item.status === "pending").length;
  const live = data.matches.filter((match) => match.status === "live");
  const featured = live[0] ?? null;
  const upcoming = data.tournaments;
  const today = data.matches.slice(0, 6);
  const leader = data.top[0];
  const queue = [
    canApplications
      ? {
          href: "/organizer/applications",
          n: pendingApps,
          title: "Заявки игроков",
          hint: pendingApps ? "Ждут подтверждения профиля" : "Новых заявок нет",
          tone: pendingApps ? "qrow qrow--warn" : "qrow",
        }
      : null,
    {
      href: "/organizer/matches",
      n: data.stats.missingScores,
      title: "Матчи без счёта",
      hint: data.stats.missingScores ? "Нужно внести результат" : "Все завершённые матчи со счётом",
      tone: data.stats.missingScores ? "qrow qrow--live" : "qrow",
    },
    {
      href: "/organizer/tournaments",
      n: data.stats.drafts,
      title: "Черновики турниров",
      hint: data.stats.drafts ? "Ещё не опубликованы" : "Черновиков нет",
      tone: "qrow",
    },
    {
      href: "/organizer/players",
      n: data.players.filter((player) => (player.verificationStatus ?? "pending") === "pending" && !player.isPlaceholder).length,
      title: "Профили на проверке",
      hint: "Игроки ждут подтверждения",
      tone: "qrow",
    },
  ].filter(Boolean) as { href: string; n: number; title: string; hint: string; tone: string }[];
  const queueTotal = queue.reduce((sum, item) => sum + item.n, 0);

  return (
    <>
      <OrganizerHeader
        eyebrow={`Оперативный штаб · ${formatDate(new Date())}`}
        title="Обзор турниров"
        description={
          live.length
            ? `Сейчас на корте ${live.length} ${plural(live.length, "матч", "матча", "матчей")}. Всё, что требует решения, собрано на одном экране.`
            : "Сейчас матчей на корте нет. Заявки, ближайшие турниры и очередь решений — на одном экране."
        }
        actions={
          <>
            {canApplications ? (
              <Link href="/organizer/applications" className="abtn">
                Заявки
                {pendingApps ? <span className="adm-count">{pendingApps}</span> : null}
              </Link>
            ) : null}
            {canCreate ? (
              <Link href="/organizer/tournaments/new" className="abtn abtn--primary">
                Создать турнир
              </Link>
            ) : null}
            <a href="https://otla.space/" className="abtn">
              На сайт
            </a>
          </>
        }
      />

      <div className="ov">
        {featured ? (
          <section className="live" aria-label="Матч на корте">
            <div className="live-bg" aria-hidden="true" />
            <div className="live-top">
              <div className="live-tags">
                <span className="pill pill--live">
                  <i />
                  Идёт матч
                </span>
                <span className="live-comp">
                  {featured.tournamentTitle}
                  {featured.round ? ` · ${featured.round}` : ""}
                </span>
              </div>
              <span className="live-meta">{featured.court || "Корт не указан"}</span>
            </div>
            <div className="live-board">
              {[featured.side1, featured.side2].map((side, index) => {
                const set = lastSet(featured);
                const mine = index === 0 ? set?.side1 : set?.side2;
                const other = index === 0 ? set?.side2 : set?.side1;
                return (
                  <div key={index} className={`lb-row${(mine ?? 0) > (other ?? 0) ? " is-ahead" : ""}`}>
                    <span className="lb-seed">{side.seed ? String(side.seed).padStart(2, "0") : "—"}</span>
                    <span className="lb-name">{sideName(side)}</span>
                    <span className="lb-sets">
                      <b>{mine ?? "—"}</b>
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="live-foot">
              <span className="live-now">
                <i />
                {featured.score || "Счёт ещё не внесён"}
              </span>
              <div className="live-actions">
                <Link className="abtn abtn--primary abtn--sm" href={`/organizer/matches?tournament=${featured.tournamentId}`}>
                  Открыть счёт
                </Link>
                <Link className="abtn abtn--sm" href={`/organizer/tournaments/${featured.tournamentId}/live`}>
                  Панель
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <section className="live" aria-label="Матч на корте">
            <div className="live-bg is-fallback" aria-hidden="true" />
            <div className="live-top">
              <div className="live-tags">
                <span className="pill pill--muted">
                  <i />
                  Корт свободен
                </span>
                <span className="live-comp">Нет live-матчей</span>
              </div>
            </div>
            <div className="live-board">
              <p className="ahead-desc">Когда матч начнётся, табло появится здесь с реальными именами и счётом.</p>
            </div>
            <div className="live-foot">
              <span className="live-now">Можно открыть расписание и внести результаты</span>
              <div className="live-actions">
                <Link className="abtn abtn--primary abtn--sm" href="/organizer/matches">
                  Матчи и счёт
                </Link>
              </div>
            </div>
          </section>
        )}

        <aside className="pnl queue" aria-label="Требуют внимания">
          <div className="pnl-head">
            <div>
              <div className="pnl-eyebrow">Очередь решений</div>
              <h2 className="pnl-title">Требуют внимания</h2>
            </div>
            <span className="queue-total">{queueTotal}</span>
          </div>
          <div className="queue-list">
            {queue.map((item) => (
              <Link key={item.href} className={item.tone} href={item.href}>
                <span className="qrow-n">{item.n}</span>
                <span className="qrow-t">
                  <b>{item.title}</b>
                  <small>{item.hint}</small>
                </span>
                <span className="qrow-a">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="m13 6 6 6-6 6" />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </aside>

        <div className="statline">
          <div className="stat">
            <span className="stat-k">Игроки в базе</span>
            <span className="stat-v">{data.stats.players}</span>
            <span className="stat-h">активные профили платформы</span>
          </div>
          <div className="stat">
            <span className="stat-k">Турниров</span>
            <span className="stat-v">{data.stats.totalTournaments}</span>
            <span className="stat-h">
              <em>{data.stats.activeTournaments}</em> идут · {data.stats.drafts} черновиков
            </span>
          </div>
          <div className="stat">
            <span className="stat-k">Завершено матчей</span>
            <span className="stat-v">{data.stats.completedMatches}</span>
            <span className="stat-h">
              {data.stats.missingScores ? <em className="live-c">{data.stats.missingScores}</em> : <em>0</em>} без счёта
            </span>
          </div>
          <div className="stat">
            <span className="stat-k">Лидер рейтинга</span>
            <span className="stat-v">{leader ? leader.points : "—"}</span>
            <span className="stat-h">
              {leader ? (
                <>
                  <em>
                    {leader.player.lastName} {leader.player.firstName}
                  </em>
                  {leader.player.city ? ` · ${leader.player.city}` : ""}
                </>
              ) : (
                "Пока нет строк рейтинга"
              )}
            </span>
          </div>
        </div>

        <section className="pnl ov-tours" aria-label="Ближайшие турниры">
          <div className="pnl-head">
            <div>
              <div className="pnl-eyebrow">Календарь</div>
              <h2 className="pnl-title">Ближайшие турниры</h2>
              <p className="pnl-sub">Набор открыт, идут или готовятся к публикации</p>
            </div>
            <Link className="pnl-link" href="/organizer/tournaments">
              Все турниры
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="org-empty">Ближайших турниров нет. Завершённые смотрите в реестре.</p>
          ) : (
            upcoming.map((tournament) => {
              const occupied = tournamentOccupiedCount(tournament);
              const fill = Math.min(100, Math.round((occupied / Math.max(1, tournament.maxParticipants)) * 100));
              return (
                <Switchable kind="tournament" itemKey={tournament.id} key={tournament.id}>
                <div className="owner-row">
                <Link className="ovt-row" href={`/organizer/tournaments/${tournament.id}`}>
                  <div className="ovt-main">
                    <div className="ovt-name">
                      {tournament.title}{" "}
                      <small>
                        {tournament.category} · {tournament.clubName || tournament.venue?.name || "клуб не указан"}
                      </small>
                    </div>
                    <div className="ovt-sub">
                      {formatDateShort(tournament.startsAt)}
                      {tournament.venue?.name ? ` · ${tournament.venue.name}` : ""}
                    </div>
                  </div>
                  <div className="ovt-dates">
                    <b>Даты</b>
                    {formatDateShort(tournament.startsAt)}
                  </div>
                  <div className="occ">
                    <div className="occ-t">
                      <span>
                        <b>{occupied}</b> / {tournament.maxParticipants}
                      </span>
                    </div>
                    <div className="occ-bar">
                      <i style={{ width: `${fill}%` }} />
                    </div>
                  </div>
                  <div className="ovt-status">
                    <span className={statusPill(tournament.status)}>
                      <i />
                      {STATUS_BY_VALUE[tournament.status]?.label ?? tournament.status}
                    </span>
                  </div>
                  <span className="ovt-arrow">→</span>
                </Link>
                <OwnerElementSwitch kind="tournament" itemKey={tournament.id} label={tournament.title} />
                </div>
                </Switchable>
              );
            })
          )}
        </section>

        <section className="pnl ov-day" aria-label="Матчи">
          <div className="pnl-head">
            <div>
              <div className="pnl-eyebrow">Расписание</div>
              <h2 className="pnl-title">Матчи</h2>
            </div>
            <Link className="pnl-link" href="/organizer/matches">
              Все матчи
            </Link>
          </div>
          {today.length === 0 ? (
            <p className="org-empty">Нет live или запланированных матчей.</p>
          ) : (
            today.map((match) => (
              <Switchable kind="match" itemKey={match.id} key={match.id}>
              <div className="owner-row">
              <Link
                className={`day-row${match.status === "live" ? " is-live" : ""}`}
                href={`/organizer/matches?tournament=${match.tournamentId}`}
              >
                <span className="day-t">
                  <b>{match.scheduledAt ? formatTime(match.scheduledAt) : "—"}</b>
                  <small>{match.court || "корт"}</small>
                </span>
                <span className="day-m">
                  <b>
                    {sideName(match.side1)} — {sideName(match.side2)}
                  </b>
                  <small>
                    {match.round || match.stage} · {match.tournamentTitle}
                  </small>
                </span>
                <span className="day-r">
                  <span className="sc">{match.score || "—"}</span>
                  <span className={`leg ${match.status === "live" ? "leg--live" : "leg--wait"}`}>
                    <i />
                    {match.status === "live" ? "Идёт" : "По плану"}
                  </span>
                </span>
              </Link>
              <OwnerElementSwitch kind="match" itemKey={match.id} label={match.tournamentTitle} />
              </div>
              </Switchable>
            ))
          )}
        </section>

        <section className="pnl feed" aria-label="Последние результаты">
          <div className="pnl-head">
            <div>
              <div className="pnl-eyebrow">Хроника</div>
              <h2 className="pnl-title">Последние результаты</h2>
            </div>
            <Link className="pnl-link" href="/organizer/audit">
              Журнал действий
            </Link>
          </div>
          {data.results.length === 0 ? (
            <p className="org-empty">Завершённых матчей пока нет.</p>
          ) : (
            <div className="feed-grid">
              {data.results.slice(0, 5).map((match) => (
                <Switchable kind="match" itemKey={match.id} key={match.id}>
                <article className="feed-item feed-item--ok">
                  <span className="feed-top">
                    <i />
                    {match.tournamentTitle}
                  </span>
                  <p>
                    <b>
                      {sideName(match.side1)} — {sideName(match.side2)}
                    </b>
                    {match.score ? ` · ${match.score}` : ""}
                  </p>
                  <small>{match.round || match.stage}</small>
                  <OwnerElementSwitch kind="match" itemKey={match.id} label={match.tournamentTitle} />
                </article>
                </Switchable>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
