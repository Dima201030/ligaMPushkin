import type { Match } from "@/lib/types";
import { hideFinishedTournamentOpenPlaque, MATCH_STATUS_LABEL } from "@/lib/domain";
import { publicSideView } from "@/lib/public-bracket";
import { formatCourtLabel, formatDateShort, formatTime, publicPlayerName } from "@/lib/utils";
import { OtlaPerson } from "./OtlaPerson";

function sidePeople(side: Match["side1"], bye?: boolean) {
  if (bye) return [];
  return (side.players ?? []).filter((player) => publicPlayerName(player) !== "Игрок");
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
  const view = publicSideView(side, bye, winner);
  const label = view.name === "Ждёт победителя" ? "Ждёт победителя" : view.name;
  return (
    <div className={`otla-match-side${winner ? " is-win" : ""}${label ? "" : " is-empty"}`}>
      <span className="otla-match-slot">{label}</span>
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
  const finishedTournament = tournamentStatus === "completed" || tournamentStatus === "cancelled";
  return (
    <div className="otla-match-list">
      {matches.map((match) => {
        const scheduled = Boolean(match.scheduledAt);
        const date = scheduled ? new Date(match.scheduledAt) : null;
        const hideStatus = hideFinishedTournamentOpenPlaque(match.status, tournamentStatus ?? match.tournamentStatus);
        const court = formatCourtLabel(match.court);
        const meta = [
          match.stage,
          date ? `${formatDateShort(date)}, ${formatTime(date)}` : finishedTournament || match.status === "completed" || match.status === "walkover" ? "" : "Время не назначено",
          court,
        ].filter(Boolean);
        return (
          <article className={`otla-match${match.status === "live" ? " is-live" : ""}`} key={match.id} data-switch={`match:${match.id}`}>
            <header className="otla-match-head">
              <p className="otla-match-meta">
                {meta.map((item, index) => (
                  <span key={`${index}-${item}`}>{item}</span>
                ))}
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
