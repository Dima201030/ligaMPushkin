import Link from "next/link";
import type { PublicBracketMatch, PublicBracketRound, PublicBracketSide, PublicBracketView } from "@/lib/public-bracket";

function SideName({ side }: { side: PublicBracketSide }) {
  if (side.waiting || side.empty) {
    return <span className="otla-bm-n is-wait">{side.name || "Ждёт победителя"}</span>;
  }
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
  const done = match.status === "completed" || match.status === "walkover";
  return (
    <article className={`otla-bm${match.live ? " is-live" : ""}${done ? " is-done" : ""}`}>
      <div className={`otla-bm-p${match.side1.winner ? " is-win" : ""}`}>
        <SideName side={match.side1} />
      </div>
      <div className={`otla-bm-p${match.side2.winner ? " is-win" : ""}`}>
        <SideName side={match.side2} />
      </div>
      <div className="otla-bm-score">{done ? match.score || "—" : match.score || ""}</div>
    </article>
  );
}

function RoundColumns({ rounds }: { rounds: PublicBracketRound[] }) {
  if (rounds.length === 0) return null;
  return (
    <div className="otla-bracket-scroll">
      <p className="otla-bracket-hint">Листайте сетку вбок, чтобы увидеть следующий круг</p>
      <div className="otla-bracket">
        {rounds.map((round, roundIndex) => {
          const next = rounds[roundIndex + 1];
          const paired = Boolean(next && next.matches.length * 2 === round.matches.length);
          const pairs = paired
            ? Array.from({ length: Math.ceil(round.matches.length / 2) }, (_, index) =>
                round.matches.slice(index * 2, index * 2 + 2),
              )
            : round.matches.map((match) => [match]);
          return (
            <section className="otla-bracket-round" key={`${round.label}-${round.index}`}>
              <h3 className="otla-bracket-label">{round.label}</h3>
              <div className={`otla-bracket-stack${paired ? " is-paired" : ""}`}>
                {pairs.map((pair) => (
                  <div className="otla-bracket-pair" key={pair.map((match) => match.id).join("-")}>
                    {pair.map((match) => (
                      <BracketMatch key={match.id} match={match} />
                    ))}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function GroupGame({ match }: { match: PublicBracketMatch }) {
  const done = match.status === "completed" || match.status === "walkover";
  return (
    <div className="otla-group-game">
      <span className={match.side1.winner ? "is-win" : match.side1.waiting ? "is-wait" : undefined}>
        {match.side1.name}
      </span>
      <span className="otla-group-score">{done ? match.score || "—" : match.score || "—"}</span>
      <span className={match.side2.winner ? "is-win" : match.side2.waiting ? "is-wait" : undefined}>
        {match.side2.name}
      </span>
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
                  <GroupGame key={match.id} match={match} />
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
