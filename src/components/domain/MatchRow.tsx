"use client";

import Link from "next/link";
import type { CategorySlug, Match } from "@/lib/types";
import { cn, formatDateShort, formatTime } from "@/lib/utils";
import { MatchStatusPill } from "@/components/ui/Badges";
import { ScoreFlip } from "@/components/motion/ScoreFlip";
import { PlayerMini } from "@/components/domain/PlayerMini";

function sidePlayers(side: Match["side1"]): NonNullable<Match["side1"]["players"]> {
  if (side.players && side.players.length > 0) return side.players;
  return side.playerIds.map((id) => ({ id }));
}

function sideLabel(side: Match["side1"]) {
  if (side.label) return side.label;
  const players = sidePlayers(side);
  if (!players.length) return "Победитель пары матчей";
  return players
    .map((player) =>
      player.firstName && player.lastName
        ? `${player.lastName} ${player.firstName.charAt(0)}.`
        : player.id.slice(0, 8),
    )
    .join(" / ");
}

function Side({
  side,
  winner,
  align = "left",
}: {
  side: Match["side1"];
  winner: boolean;
  align?: "left" | "right";
}) {
  const players = sidePlayers(side);
  // API often sets side.label to the same names; prefer structured players so
  // we can link /players/{slug} instead of plain text.
  const named = players.filter((player) => player.firstName && player.lastName);
  const empty = named.length === 0 && !side.label && players.length === 0;

  return (
    <div className={cn("flex min-w-0 items-center gap-2", align === "right" && "justify-end text-right")}>
      {align === "right" && side.seed && <Seed seed={side.seed} />}
      <div
        className={cn(
          "min-w-0",
          winner ? "font-bold text-ink" : "font-medium text-ink-soft",
          empty && "italic text-ink-faint",
          align === "right" && "flex flex-col items-end",
        )}
      >
        {named.length > 0 ? (
          <div className={cn("flex min-w-0 flex-col gap-1.5", align === "right" && "items-end")}>
            {named.map((player) => (
              <PlayerMini
                key={player.id}
                className={cn(align === "right" && "flex-row-reverse text-right")}
                player={{
                  id: player.id,
                  firstName: player.firstName!,
                  lastName: player.lastName!,
                  slug: player.slug,
                  category: player.category as CategorySlug | undefined,
                }}
              />
            ))}
          </div>
        ) : side.label ? (
          <span className="truncate text-sm">{side.label}</span>
        ) : empty ? (
          <span className="truncate text-sm">Победитель пары матчей</span>
        ) : (
          <span className="truncate text-sm">
            {players.map((player, index) => (
              <span key={player.id}>
                {index > 0 ? " / " : null}
                {player.id.slice(0, 8)}
              </span>
            ))}
          </span>
        )}
      </div>
      {align === "left" && side.seed && <Seed seed={side.seed} />}
    </div>
  );
}

function Seed({ seed }: { seed: number }) {
  return (
    <span
      className="grid size-5 shrink-0 place-items-center rounded-full border border-line text-[0.56rem] font-medium tabular-nums text-ink-faint"
      title={`Посев ${seed}`}
    >
      {seed}
    </span>
  );
}

export function MatchRow({
  match,
  showTournament = true,
  tournamentStatus,
}: {
  match: Match;
  showTournament?: boolean;
  tournamentStatus?: string | null;
}) {
  const scheduled = Boolean(match.scheduledAt);
  const date = scheduled ? new Date(match.scheduledAt) : null;
  const plaqueTournamentStatus = tournamentStatus ?? match.tournamentStatus;

  return (
    <div
      className={cn(
        "px-4 py-4 transition-colors",
        match.status === "live" && "match-live-glow",
        match.winner && match.status === "completed" && "winner-path-soft",
      )}
    >
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.7rem] font-medium text-ink-muted">
          {showTournament ? (
            <>
              <Link
                href={`/tournaments/${match.tournamentSlug ?? match.tournamentId}`}
                className="font-semibold text-ink-soft transition-colors hover:text-accent"
              >
                {match.tournamentTitle}
              </Link>
              <span className="text-ink-faint">·</span>
            </>
          ) : null}
          <span>{match.stage}</span>
          <span className="text-ink-faint">·</span>
          <span>
            {date ? `${formatDateShort(date)}, ${formatTime(date)}` : "Время не назначено"}
          </span>
          {match.court && (
            <>
              <span className="text-ink-faint">·</span>
              <span>{match.court}</span>
            </>
          )}
        </div>
        <MatchStatusPill
          status={match.status}
          tournamentStatus={plaqueTournamentStatus}
          className="shrink-0"
        />
      </div>

      <div className="hidden grid-cols-[1fr_auto_1fr] items-center gap-3 md:grid">
        <Side side={match.side1} winner={match.winner === 1} />
        <div className="min-w-[78px] text-center">
          {match.score ? (
            <ScoreFlip
              value={match.score}
              className={cn(
                "inline-block text-[0.82rem] font-medium tracking-tight",
                match.status === "live" ? "text-negative" : "text-ink",
              )}
            />
          ) : (
            <span className="text-[0.72rem] font-medium text-ink-faint">
              {match.status === "cancelled" || !date ? "—" : formatTime(date)}
            </span>
          )}
        </div>
        <Side side={match.side2} winner={match.winner === 2} align="right" />
      </div>

      <div className="flex items-start justify-between gap-3 md:hidden">
        <div className="grid min-w-0 flex-1 gap-2">
          <Side side={match.side1} winner={match.winner === 1} />
          <Side side={match.side2} winner={match.winner === 2} />
        </div>
        <div className="shrink-0 pt-0.5 text-right">
          {match.score ? (
            <ScoreFlip
              value={match.score}
              className={cn(
                "inline-block text-[0.9rem] font-medium tracking-tight",
                match.status === "live" ? "text-negative" : "text-ink",
              )}
            />
          ) : (
            <span className="text-[0.78rem] font-medium text-ink-faint">
              {match.status === "cancelled" || !date ? "—" : formatTime(date)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function MatchCompact({ match }: { match: Match }) {
  return (
    <div className="border-b border-divider px-4 py-3.5 last:border-b-0">
      <div className="flex items-center justify-between gap-3 text-[0.68rem] font-medium text-ink-muted">
        <span className="truncate">{match.tournamentTitle}</span>
        <span className="shrink-0">{match.scheduledAt ? formatDateShort(match.scheduledAt) : "—"}</span>
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className={cn("truncate text-[0.82rem]", match.winner === 1 ? "font-bold" : "text-ink-soft")}>
            {sideLabel(match.side1)}
          </div>
          <div className={cn("truncate text-[0.82rem]", match.winner === 2 ? "font-bold" : "text-ink-soft")}>
            {sideLabel(match.side2)}
          </div>
        </div>
        <div className="shrink-0 text-right text-[0.78rem] font-medium tabular-nums leading-relaxed text-ink-soft">
          {match.score ? (
            match.score.split(", ").map((set, index) => <div key={index}>{set}</div>)
          ) : (
            <span className="text-ink-faint">—</span>
          )}
        </div>
      </div>
    </div>
  );
}
