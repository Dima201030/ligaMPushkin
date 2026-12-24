import type { Match } from "@/lib/types";
import { hideFinishedTournamentOpenPlaque, MATCH_STATUS_LABEL } from "@/lib/domain";
import { formatDateShort, formatTime } from "@/lib/utils";
import { OtlaPerson } from "./OtlaPerson";

function sidePeople(side: Match["side1"], bye?: boolean) {
  if (bye) return [];
  return (side.players ?? []).filter((player) => player.firstName && player.lastName);
}

function SideBlock({
  side,
  bye,
  winner,
}: {
  side: Match["side1"];
  bye?: boolean;
  winner: boolean;
}) {
  const people = sidePeople(side, bye);
  if (people.length > 0) {
    return (
      <div className={`otla-match-side${winner ? " is-win" : ""}`}>
        {people.map((player) => (
          <OtlaPerson
            key={player.id}
            firstName={player.firstName!}
            lastName={player.lastName!}
            slug={player.slug}
            category={player.category}
          />
        ))}
      </div>
    );
  }
  const label = bye ? "Пропуск" : side.label?.trim();
  return (
    <div className={`otla-match-side${winner ? " is-win" : ""}${label ? "" : " is-empty"}`}>
      <span className="otla-match-slot">{label || ""}</span>
    </div>
  );
}

export function OtlaMatchList({
  matches,
  tournamentStatus,
}: {
  matches: Match[];
  tournamentStatus?: string | null;
}) {
  return (
    <div className="otla-match-list">
      {matches.map((match) => {
        const scheduled = Boolean(match.scheduledAt);
        const date = scheduled ? new Date(match.scheduledAt) : null;
        const hideStatus = hideFinishedTournamentOpenPlaque(match.status, tournamentStatus ?? match.tournamentStatus);
        return (
          <article className={`otla-match${match.status === "live" ? " is-live" : ""}`} key={match.id}>
            <header className="otla-match-head">
              <p className="otla-match-meta">
                <span>{match.stage}</span>
                <span>{date ? `${formatDateShort(date)}, ${formatTime(date)}` : "Время не назначено"}</span>
                {match.court ? <span>{match.court}</span> : null}
              </p>
              {hideStatus ? null : (
                <span className={`otla-match-status is-${match.status}`}>{MATCH_STATUS_LABEL[match.status]}</span>
              )}
            </header>
            <div className="otla-match-body">
              <div className="otla-match-sides">
                <SideBlock side={match.side1} bye={match.side1Bye} winner={match.winner === 1} />
                <SideBlock side={match.side2} bye={match.side2Bye} winner={match.winner === 2} />
              </div>
              <div className="otla-match-score">{match.score?.trim() || "—"}</div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
