import type { PrintSheet, PrintSheetMatch, PrintSheetRound, PrintSheetSlot } from "@/lib/print-sheet";
import { FORMAT_LABEL } from "@/lib/domain";
import type { TournamentFormat } from "@/lib/types";
import { PrintSheetActions } from "./PrintSheetActions";

function formatLabel(format: string): string {
  return FORMAT_LABEL[format as TournamentFormat] ?? format;
}

function cellClass(result: PrintSheetSlot["cells"][number]["result"]): string {
  if (result === "self") return "print-cross-self";
  if (result === "win") return "print-cross-win";
  if (result === "loss") return "print-cross-loss";
  return "print-cross-empty";
}

function GroupCrossTable({ title, slots }: { title: string; slots: PrintSheetSlot[] }) {
  return (
    <div className="print-group">
      <h3>{title}</h3>
      <table className="print-cross">
        <thead>
          <tr>
            <th className="print-cross-num">№</th>
            <th className="print-cross-name">Участник</th>
            {slots.map((slot, index) => (
              <th key={`${slot.code}-h`}>{index + 1}</th>
            ))}
            <th>О</th>
            <th>М</th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot, index) => (
            <tr key={slot.code} className={slot.qualifies ? "print-qualify" : undefined}>
              <td className="print-cross-num">{index + 1}</td>
              <td className="print-cross-name">{slot.name}</td>
              {slot.cells.map((cell, cellIndex) => (
                <td key={`${slot.code}-${cellIndex}`} className={cellClass(cell.result)}>
                  {cell.text}
                </td>
              ))}
              <td className="print-cross-stat">{slot.points}</td>
              <td className="print-cross-stat">{slot.place ?? ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MatchBox({ match }: { match: PrintSheetMatch }) {
  return (
    <div className="print-match">
      <div className="print-match-head">
        <span>{match.number ? `Матч ${match.number}` : match.title}</span>
        <span>{match.score || "счёт"}</span>
      </div>
      <div className={match.winner === 1 ? "print-slot print-slot-win" : "print-slot"}>{match.side1}</div>
      <div className={match.winner === 2 ? "print-slot print-slot-win" : "print-slot"}>{match.side2}</div>
      {match.court ? <div className="print-match-meta">{match.court}</div> : null}
    </div>
  );
}

function PlayoffRounds({ rounds, title }: { rounds: PrintSheetRound[]; title: string }) {
  if (rounds.length === 0) return null;
  return (
    <section className="print-block print-playoff-page">
      <h2>{title}</h2>
      {rounds.map((round) => (
        <div key={`${title}-${round.index}`} className="print-round">
          <h3>{round.label}</h3>
          <div className={round.matches.length > 2 ? "print-round-matches print-round-matches-many" : "print-round-matches"}>
            {round.matches.map((match) => (
              <MatchBox key={match.id} match={match} />
            ))}
          </div>
        </div>
      ))}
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
              <section className="print-block">
                <h2>Группы</h2>
                <p className="print-legend">
                  Каждый играет с каждым. В клетке счёт этого участника. О — очки: 2 за победу, 1 за поражение. М — место.
                  Жирным отмечены места выхода в плей-офф.
                </p>
                <div className={sheet.groups.length > 1 ? "print-groups print-groups-many" : "print-groups"}>
                  {sheet.groups.map((group) => (
                    <GroupCrossTable key={group.letter} title={group.name} slots={group.slots} />
                  ))}
                </div>
              </section>
            ) : null}

            {sheet.roundRobin ? (
              <section className="print-block">
                <h2>Круговая таблица</h2>
                <p className="print-legend">Каждый играет с каждым. О — очки: 2 за победу, 1 за поражение. М — место.</p>
                <GroupCrossTable title="Круговая" slots={sheet.roundRobin.slots} />
              </section>
            ) : null}

            <PlayoffRounds rounds={sheet.playoffRounds} title="Плей-офф" />
            {sheet.thirdPlace ? (
              <section className="print-block">
                <h2>Матч за 3-е место</h2>
                <MatchBox match={sheet.thirdPlace} />
              </section>
            ) : null}

            <PlayoffRounds rounds={sheet.mainRounds} title="Сетка" />
            <PlayoffRounds rounds={sheet.lowerRounds} title="Нижняя сетка" />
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
