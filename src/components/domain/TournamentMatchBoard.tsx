"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Match } from "@/lib/types";
import { useTournamentMatchesLive } from "@/lib/live/useTournamentMatchesLive";
import { buildPublicBracket, mergeMatchSnapshots, publicBracketHasDraw } from "@/lib/public-bracket";
import { OtlaMatchList } from "@/components/otla/OtlaMatchList";
import { OtlaTournamentBracket } from "@/components/otla/OtlaTournamentBracket";
import { plural } from "@/lib/utils";

export function TournamentMatchBoard({
  slug,
  clubSlug,
  initialMatches,
  initialDraw,
  format,
  tournamentStatus,
}: {
  slug: string;
  clubSlug?: string;
  initialMatches: Match[];
  initialDraw?: Match[];
  format?: string;
  tournamentStatus?: string;
}) {
  const { matches, mode, updatedAt, tournamentStatus: liveTournamentStatus } = useTournamentMatchesLive(
    { kind: "public", slug, clubSlug },
    { initialMatches, enabled: true },
  );
  const plaqueTournamentStatus = liveTournamentStatus || tournamentStatus;
  const [pulse, setPulse] = useState(false);
  const prevUpdated = useRef<number | null>(null);
  const draw = useMemo(
    () => mergeMatchSnapshots(initialDraw && initialDraw.length > 0 ? initialDraw : initialMatches, matches),
    [initialDraw, initialMatches, matches],
  );
  const view = useMemo(() => buildPublicBracket(format || "olympic", draw), [format, draw]);
  const showDraw = publicBracketHasDraw(view);
  const listMatches = matches.filter((match) => match.status !== "bye" && !match.isBye);

  useEffect(() => {
    if (!updatedAt) return;
    if (prevUpdated.current && prevUpdated.current !== updatedAt) {
      setPulse(true);
      const id = window.setTimeout(() => setPulse(false), 900);
      return () => window.clearTimeout(id);
    }
    prevUpdated.current = updatedAt;
  }, [updatedAt]);

  const liveHint =
    mode === "sse" ? "Онлайн" : mode === "poll" ? "Автообновление" : null;

  return (
    <>
      {showDraw ? (
        <section className={`otla-board${pulse ? " live-board-pulse" : ""}`}>
          <div className="otla-board-head">
            <div>
              <h2>Сетка турнира</h2>
              {liveHint ? (
                <p className="otla-board-live">
                  {liveHint}
                  {updatedAt
                    ? ` · обновлено ${new Date(updatedAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                    : ""}
                </p>
              ) : null}
            </div>
          </div>
          <div className="otla-board-body">
            <OtlaTournamentBracket view={view} />
          </div>
        </section>
      ) : null}

      <section className={`otla-board${pulse ? " live-board-pulse" : ""}`}>
        <div className="otla-board-head">
          <div>
            <h2>Матчи турнира</h2>
            {liveHint && !showDraw ? (
              <p className="otla-board-live">
                {liveHint}
                {updatedAt
                  ? ` · обновлено ${new Date(updatedAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
                  : ""}
              </p>
            ) : null}
          </div>
          <span className="otla-board-count">
            {listMatches.length} {plural(listMatches.length, "матч", "матча", "матчей")}
          </span>
        </div>
        <div className="otla-board-body">
          {listMatches.length > 0 ? (
            <OtlaMatchList matches={listMatches} tournamentStatus={plaqueTournamentStatus} />
          ) : (
            <p className="otla-empty-draw">Матчи появятся после жеребьёвки и публикации расписания организатором.</p>
          )}
        </div>
      </section>
    </>
  );
}
