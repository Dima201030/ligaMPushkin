"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Lock, Star, Users } from "lucide-react";
import type { Team, TeamTie } from "@/lib/types";
import { getPublicTeams, getPublicTies } from "@/lib/api/teams";
import { cn, formatCourtLabel, formatDateTime, plural, publicPlayerName } from "@/lib/utils";
import { canSeePublicLineup } from "@/components/domain/publicLineupVisibility";
import { hideFinishedTournamentOpenPlaque } from "@/lib/domain";

const STATUS_LABEL: Record<string, string> = {
  scheduled: "Запланирована",
  live: "Идёт",
  completed: "Завершена",
  cancelled: "Отменена",
  walkover: "Техническая",
  bye: "Пропуск",
};

function fullName(player: { firstName: string; lastName: string }) {
  return publicPlayerName(player);
}

export function TeamTournamentView({
  slug,
  clubSlug,
  tournamentStatus,
}: {
  slug: string;
  clubSlug?: string;
  tournamentStatus?: string;
}) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [ties, setTies] = useState<TeamTie[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const opts = clubSlug ? { clubSlug } : undefined;
      const [teamsResult, tiesResult] = await Promise.all([
        getPublicTeams(slug, opts),
        getPublicTies(slug, opts),
      ]);
      if (cancelled) return;
      if (teamsResult.ok) setTeams(teamsResult.teams);
      if (tiesResult.ok) setTies(tiesResult.ties);
      setLoaded(true);
    })();
    const reload = () => {
      void (async () => {
        const opts = clubSlug ? { clubSlug } : undefined;
        const [teamsResult, tiesResult] = await Promise.all([
          getPublicTeams(slug, opts),
          getPublicTies(slug, opts),
        ]);
        if (cancelled) return;
        if (teamsResult.ok) setTeams(teamsResult.teams);
        if (tiesResult.ok) setTies(tiesResult.ties);
      })();
    };
    window.addEventListener("otla-switch-change", reload);
    window.addEventListener("focus", reload);
    return () => {
      cancelled = true;
      window.removeEventListener("otla-switch-change", reload);
      window.removeEventListener("focus", reload);
    };
  }, [slug, clubSlug]);

  const grouped = useMemo(() => {
    const map = new Map<string, TeamTie[]>();
    for (const tie of ties) {
      const label = tie.roundLabel || `Раунд ${tie.roundIndex + 1}`;
      const list = map.get(label) ?? [];
      list.push(tie);
      map.set(label, list);
    }
    return [...map.entries()];
  }, [ties]);

  if (!loaded || (teams.length === 0 && ties.length === 0)) return null;

  return (
    <>
      {teams.length > 0 ? (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-6">
            <h2 className="text-lg">Команды</h2>
            <span className="text-xs font-medium text-ink-muted">{teams.length} {plural(teams.length, "команда", "команды", "команд")}</span>
          </div>
          <div className="grid gap-px bg-line sm:grid-cols-2">
            {teams.map((team) => (
              <article key={team.id} className="bg-card p-4" data-switch={`team:${team.id}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[0.9rem] font-semibold text-ink">{team.name}</h3>
                  {team.seed ? (
                    <span className="badge badge-neutral text-[0.55rem]">Посев {team.seed}</span>
                  ) : null}
                </div>
                <ul className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
                  {team.members.map((member) => (
                    <li key={member.playerId} className="inline-flex items-center gap-1 text-[0.7rem] text-ink-soft">
                      {team.captainId === member.playerId ? (
                        <Star className="size-3 text-accent" aria-label="Капитан" />
                      ) : null}
                      {member.slug ? (
                        <Link href={`/players/${member.slug}`} className="hover:text-accent">
                          {fullName(member)}
                        </Link>
                      ) : (
                        <span>{fullName(member)}</span>
                      )}
                      {member.role === "reserve" ? (
                        <span className="text-[0.55rem] uppercase text-ink-faint">запас</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {ties.length > 0 ? (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-6">
            <h2 className="text-lg">Командные встречи</h2>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
              <Users className="size-3.5" aria-hidden="true" />
              {ties.length}
            </span>
          </div>
          <div>
            {grouped.map(([label, list]) => (
              <div key={label} className="border-b border-line last:border-b-0">
                <p className="bg-surface/60 px-5 py-2 text-[0.58rem] uppercase tracking-[0.16em] text-ink-muted md:px-6">
                  {label}
                </p>
                <ul className="divide-y divide-line">
                  {list.map((tie) => (
                    <PublicTie key={tie.id} tie={tie} tournamentStatus={tournamentStatus} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

function PublicTie({ tie, tournamentStatus }: { tie: TeamTie; tournamentStatus?: string }) {
  const [open, setOpen] = useState(false);
  const canSeeLineup = canSeePublicLineup(tie);
  const bothPublished = tie.homeLineupPublished && tie.awayLineupPublished;
  const homeName = tie.homeTeam?.name ?? "Победитель пары";
  const awayName = tie.awayTeam?.name ?? "Победитель пары";
  const finished = tie.status === "completed";
  const lineupStatus = !canSeeLineup
    ? "составы закрыты"
    : bothPublished
      ? "составы опубликованы"
      : "составы открыты";

  return (
    <li data-switch={`team_tie:${tie.id}`}>
      <button
        type="button"
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-left transition-colors hover:bg-surface/50 md:px-6"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.84rem] font-medium text-ink">
              {homeName} — {awayName}
            </span>
            {hideFinishedTournamentOpenPlaque(tie.status, tournamentStatus) ? null : (
              <span
                className={cn(
                  "badge text-[0.55rem]",
                  tie.status === "live"
                    ? "badge-negative"
                    : finished
                      ? "badge-positive"
                      : "badge-neutral",
                )}
              >
                {STATUS_LABEL[tie.status] ?? tie.status}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.62rem] text-ink-muted">
            {[
              tie.scheduledAt ? formatDateTime(tie.scheduledAt) : tournamentStatus === "completed" ? "" : "Время уточняется",
              formatCourtLabel(tie.court),
            ]
              .filter(Boolean)
              .map((item) => (
                <span key={item}>{item}</span>
              ))}
            <span className="inline-flex items-center gap-1">
              <Lock className="size-2.5" aria-hidden="true" />
              {lineupStatus}
            </span>
          </div>
        </div>
        <span className="font-display text-lg tabular-nums text-ink">
          {tie.homePoints}:{tie.awayPoints}
        </span>
        <ChevronDown className={cn("size-4 text-ink-faint transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>

      {open ? (
        <div className="border-t border-line bg-surface/40 px-5 py-3 md:px-6">
          <table className="hidden w-full text-left text-[0.7rem] md:table">
            <thead>
              <tr className="text-[0.55rem] uppercase tracking-[0.12em] text-ink-muted">
                <th className="pb-2 font-medium">Мини-матч</th>
                <th className="pb-2 font-medium">Хозяева</th>
                <th className="pb-2 font-medium">Гости</th>
                <th className="pb-2 text-right font-medium">Счёт</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {tie.rubbers.map((rubber) => (
                <tr key={rubber.id}>
                  <td className="py-1.5 pr-3 text-ink-soft">{rubber.label}</td>
                  <td className="py-1.5 pr-3 text-ink">
                    {canSeeLineup && rubber.home.length > 0 ? rubber.home.map(fullName).join(" / ") : "—"}
                  </td>
                  <td className="py-1.5 pr-3 text-ink">
                    {canSeeLineup && rubber.away.length > 0 ? rubber.away.map(fullName).join(" / ") : "—"}
                  </td>
                  <td className="py-1.5 text-right tabular-nums text-ink">
                    {rubber.scoreText ??
                      (hideFinishedTournamentOpenPlaque(rubber.status ?? "scheduled", tournamentStatus)
                        ? "—"
                        : STATUS_LABEL[rubber.status ?? "scheduled"])}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-line/70 md:hidden">
            {tie.rubbers.map((rubber) => (
              <li key={rubber.id} className="py-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[0.72rem] font-medium text-ink-soft">{rubber.label}</p>
                  <p className="text-[0.78rem] tabular-nums text-ink">
                    {rubber.scoreText ??
                      (hideFinishedTournamentOpenPlaque(rubber.status ?? "scheduled", tournamentStatus)
                        ? "—"
                        : STATUS_LABEL[rubber.status ?? "scheduled"])}
                  </p>
                </div>
                <div className="mt-1.5 space-y-1 text-[0.72rem] text-ink">
                  <p>
                    <span className="text-[0.58rem] uppercase tracking-[0.1em] text-ink-faint">
                      Хозяева ·{" "}
                    </span>
                    {canSeeLineup && rubber.home.length > 0 ? rubber.home.map(fullName).join(" / ") : "—"}
                  </p>
                  <p>
                    <span className="text-[0.58rem] uppercase tracking-[0.1em] text-ink-faint">
                      Гости ·{" "}
                    </span>
                    {canSeeLineup && rubber.away.length > 0 ? rubber.away.map(fullName).join(" / ") : "—"}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {tie.winnerTeamId ? (
            <p className="mt-2 text-[0.68rem] font-medium text-positive">
              Победа: {tie.winnerTeamId === tie.homeTeam?.id ? homeName : awayName}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
