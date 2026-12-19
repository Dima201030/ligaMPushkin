import type { PrintSheet, PrintSheetMatch, PrintSheetRound } from "@/lib/print-sheet";
import { FORMAT_LABEL } from "@/lib/domain";
import type { TournamentFormat } from "@/lib/types";
import { PrintSheetActions } from "./PrintSheetActions";

function formatLabel(format: string): string {
  return FORMAT_LABEL[format as TournamentFormat] ?? format;
}

function MatchBox({ match, compact = false }: { match: PrintSheetMatch; compact?: boolean }) {
  return (
    <div className={compact ? "print-match print-match-compact" : "print-match"}>
      <div className={match.winner === 1 ? "print-slot print-slot-win" : "print-slot"}>{match.side1}</div>
      <div className={match.winner === 2 ? "print-slot print-slot-win" : "print-slot"}>{match.side2}</div>
      <div className="print-match-meta">
        <span>{match.score || "счёт"}</span>
        {match.court ? <span>{match.court}</span> : null}
      </div>
    </div>
  );
}

function BracketColumns({ rounds, title }: { rounds: PrintSheetRound[]; title: string }) {
  if (rounds.length === 0) return null;
  const dense = (rounds[0]?.matches.length ?? 0) > 8;
  return (
    <section className="print-block">
      <h2>{title}</h2>
      <div
        className={dense ? "print-bracket print-bracket-dense" : "print-bracket"}
        style={{ ["--print-rounds" as string]: String(rounds.length) }}
      >
        {rounds.map((round) => (
          <div key={`${title}-${round.index}`} className="print-bracket-round">
            <p className="print-round-label">{round.label}</p>
            <div className="print-bracket-matches">
              {round.matches.map((match) => (
                <MatchBox key={match.id} match={match} compact />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function GamesTable({ games }: { games: PrintSheetMatch[] }) {
  if (games.length === 0) return null;
  return (
    <section className="print-block print-games">
      <h2>Игры</h2>
      <table>
        <thead>
          <tr>
            <th>№</th>
            <th>Этап</th>
            <th>Игрок / пара</th>
            <th>Игрок / пара</th>
            <th>Счёт</th>
            <th>Корт</th>
          </tr>
        </thead>
        <tbody>
          {games.map((game, index) => (
            <tr key={game.id}>
              <td>{index + 1}</td>
              <td>{game.title}</td>
              <td className={game.winner === 1 ? "print-win" : undefined}>{game.side1}</td>
              <td className={game.winner === 2 ? "print-win" : undefined}>{game.side2}</td>
              <td>{game.score || ""}</td>
              <td>{game.court || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function TournamentPrintSheet({
  tournamentId,
  title,
  subtitle,
  format,
  sheet,
}: {
  tournamentId: string;
  title: string;
  subtitle: string;
  format: string;
  sheet: PrintSheet;
}) {
  const hasBracket =
    sheet.groups.length > 0 ||
    sheet.playoffRounds.length > 0 ||
    sheet.mainRounds.length > 0 ||
    sheet.lowerRounds.length > 0 ||
    Boolean(sheet.roundRobin) ||
    Boolean(sheet.thirdPlace) ||
    Boolean(sheet.grandFinal);
  const sideBySide = sheet.groups.length > 0 && sheet.groups.length <= 2 && sheet.playoffRounds.length > 0;

  return (
    <div className="print-sheet-page">
      <PrintSheetActions tournamentId={tournamentId} />
      <article className="print-sheet">
        <header className="print-sheet-head">
          <p className="print-kicker">Сетка и игры</p>
          <h1>{title}</h1>
          <p className="print-sub">
            {formatLabel(format)}
            {subtitle ? ` · ${subtitle}` : ""}
          </p>
        </header>

        {!hasBracket ? (
          <p className="print-empty">Сетка ещё не создана — печатать нечего.</p>
        ) : (
          <>
            {sheet.groups.length > 0 ? (
              <div className={sideBySide ? "print-groups-playoff" : "print-stack"}>
                <section className="print-block">
                  <h2>Группы</h2>
                  <div className={sheet.groups.length > 2 ? "print-groups print-groups-many" : "print-groups"}>
                    {sheet.groups.map((group) => (
                      <div key={group.letter} className="print-group">
                        <h3>{group.name}</h3>
                        <ol>
                          {group.slots.map((slot) => (
                            <li key={slot.code} className={slot.qualifies ? "print-qualify" : undefined}>
                              <span className="print-code">{slot.code}</span>
                              <span className="print-name">{slot.name}</span>
                              <span className="print-record">
                                {slot.wins}:{slot.losses}
                              </span>
                            </li>
                          ))}
                        </ol>
                        <ul className="print-group-matches">
                          {group.matches.map((match) => (
                            <li key={match.id}>
                              <span>
                                {match.side1} — {match.side2}
                              </span>
                              <span>{match.score || "—"}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
                {sideBySide ? (
                  <div className="print-playoff-col">
                    <BracketColumns rounds={sheet.playoffRounds} title="Плей-офф" />
                    {sheet.thirdPlace ? (
                      <section className="print-block">
                        <h2>Матч за 3-е место</h2>
                        <MatchBox match={sheet.thirdPlace} />
                      </section>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {!sideBySide && sheet.playoffRounds.length > 0 ? (
              <div className="print-playoff-page">
                <BracketColumns rounds={sheet.playoffRounds} title="Плей-офф" />
              </div>
            ) : null}
            {!sideBySide && sheet.thirdPlace ? (
              <section className="print-block">
                <h2>Матч за 3-е место</h2>
                <MatchBox match={sheet.thirdPlace} />
              </section>
            ) : null}

            {sheet.roundRobin ? (
              <section className="print-block">
                <h2>Круговая таблица</h2>
                <ol className="print-rr">
                  {sheet.roundRobin.slots.map((slot) => (
                    <li key={slot.code}>
                      <span className="print-code">{slot.code}</span>
                      <span className="print-name">{slot.name}</span>
                      <span className="print-record">
                        {slot.wins}:{slot.losses}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            <BracketColumns rounds={sheet.mainRounds} title="Сетка" />
            <BracketColumns rounds={sheet.lowerRounds} title="Нижняя сетка" />
            {sheet.grandFinal ? (
              <section className="print-block">
                <h2>Гранд-финал</h2>
                <MatchBox match={sheet.grandFinal} />
              </section>
            ) : null}

            <GamesTable games={sheet.games} />
          </>
        )}
      </article>
    </div>
  );
}
