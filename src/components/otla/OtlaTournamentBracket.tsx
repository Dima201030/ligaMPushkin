import Link from "next/link";
import type { PublicBracketMatch, PublicBracketRound, PublicBracketSide, PublicBracketView } from "@/lib/public-bracket";

function SideName({ side }: { side: PublicBracketSide }) {
  if (side.empty) return <span className="otla-bm-n is-empty" />;
  if (side.slug) {
    return (
      <Link className="otla-bm-n" href={`/players/${side.slug}`}>
        {side.name}
      </Link>
    );
  }
  return <span className="otla-bm-n">{side.name}</span>;
}

function BracketMatch({ match }: { match: PublicBracketMatch }) {
  return (
    <article className={`otla-bm${match.live ? " is-live" : ""}${match.status === "completed" || match.status === "walkover" ? " is-done" : ""}`}>
      <div className={`otla-bm-p${match.side1.winner ? " is-win" : ""}`}>
        <SideName side={match.side1} />
      </div>
      <div className={`otla-bm-p${match.side2.winner ? " is-win" : ""}`}>
        <SideName side={match.side2} />
      </div>
      <div className="otla-bm-score">{match.score || ""}</div>
    </article>
  );
}

function RoundColumns({ rounds }: { rounds: PublicBracketRound[] }) {
  if (rounds.length === 0) return null;
  return (
    <div className="otla-bracket-scroll">
      <p className="otla-bracket-hint">Листайте сетку вбок</p>
      <div className="otla-bracket">
        {rounds.map((round) => (
          <section className="otla-bracket-round" key={`${round.label}-${round.index}`}>
            <h3 className="otla-bracket-label">
              {round.label}
              <span>{round.matches.length}</span>
            </h3>
            <div className="otla-bracket-stack">
              {round.matches.map((match) => (
                <BracketMatch key={match.id} match={match} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

export function OtlaTournamentBracket({ view }: { view: PublicBracketView }) {
  return (
    <div className="otla-draw">
      {view.groups.length > 0 ? (
        <div className="otla-groups">
          {view.groups.map((group) => (
            <section className="otla-group" key={group.letter}>
              <h3>{group.name}</h3>
              <ol className="otla-group-table">
                {group.players.map((player, index) => (
                  <li key={player.key}>
                    <span className="otla-group-place">{index + 1}</span>
                    {player.slug ? (
                      <Link href={`/players/${player.slug}`}>{player.name}</Link>
                    ) : (
                      <span>{player.name}</span>
                    )}
                    <span className="otla-group-rec">
                      {player.wins}–{player.losses}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="otla-group-games">
                {group.matches.map((match) => (
                  <div className="otla-group-game" key={match.id}>
                    <span className={match.side1.winner ? "is-win" : undefined}>{match.side1.name}</span>
                    <span className="otla-group-score">{match.score || "—"}</span>
                    <span className={match.side2.winner ? "is-win" : undefined}>{match.side2.name}</span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : null}

      {view.roundRobinPlayers.length > 0 ? (
        <section className="otla-group">
          <h3>Круговой турнир</h3>
          <ol className="otla-group-table">
            {view.roundRobinPlayers.map((player, index) => (
              <li key={player.key}>
                <span className="otla-group-place">{index + 1}</span>
                {player.slug ? <Link href={`/players/${player.slug}`}>{player.name}</Link> : <span>{player.name}</span>}
                <span className="otla-group-rec">
                  {player.wins}–{player.losses}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {view.playoffRounds.length > 0 ? (
        <div className="otla-draw-block">
          <h3 className="otla-draw-title">Плей-офф</h3>
          <RoundColumns rounds={view.playoffRounds} />
        </div>
      ) : null}

      {view.mainRounds.length > 0 ? (
        <div className="otla-draw-block">
          <h3 className="otla-draw-title">Сетка</h3>
          <RoundColumns rounds={view.mainRounds} />
        </div>
      ) : null}

      {view.lowerRounds.length > 0 ? (
        <div className="otla-draw-block">
          <h3 className="otla-draw-title">Нижняя сетка</h3>
          <RoundColumns rounds={view.lowerRounds} />
        </div>
      ) : null}

      {view.thirdPlace ? (
        <div className="otla-draw-block">
          <h3 className="otla-draw-title">Матч за 3-е место</h3>
          <BracketMatch match={view.thirdPlace} />
        </div>
      ) : null}

      {view.grandFinal ? (
        <div className="otla-draw-block">
          <h3 className="otla-draw-title">Гранд-финал</h3>
          <BracketMatch match={view.grandFinal} />
        </div>
      ) : null}
    </div>
  );
}
