"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardEdit,
  Network,
  RefreshCw,
  Trophy,
  Zap,
} from "lucide-react";
import type { Match, TournamentFormat, TournamentStatus, TournamentType } from "@/lib/types";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";
import { FORMAT_LABEL } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api/client";
import {
  assignPlayoffSlot,
  disqualifyMatch,
  fetchOrganizerBracket,
  generateBracket,
  parseScoreDraft,
  publishBracket,
  retireMatch,
  submitScore,
  updateSchedule,
  walkover,
  withFreshMatchVersion,
  type BracketMeta,
} from "@/lib/api/matches";
import { updateOrganizerTournament } from "@/lib/api/tournaments";
import { useTournamentMatchesLive } from "@/lib/live/useTournamentMatchesLive";
import {
  buildLiveGrid,
  canEnterScore,
  hasRecordedResults,
  isScored,
  liveSideName,
  playoffRoundsFor,
  type LiveGridCell,
  type LiveGridGroup,
} from "@/lib/live-grid";
import { normalizeQualifiers } from "@/lib/bracket";
import { Modal } from "@/components/motion/Modal";
import { DemoNote, Panel } from "./OrganizerUI";

type SetRow = { a: string; b: string };
type BestOf = 1 | 3;
type StageTab = "groups" | "playoff";

const EMPTY_SET: SetRow = { a: "", b: "" };

export type LivePlayoffEntrant = {
  playerId: string;
  partnerId?: string;
  label: string;
};

function scoreTextToRows(score: string | undefined, bestOf: BestOf): SetRow[] {
  if (!score?.trim()) {
    return bestOf === 1 ? [{ ...EMPTY_SET }] : [{ ...EMPTY_SET }, { ...EMPTY_SET }];
  }
  const parsed = parseScoreDraft(score);
  if (!parsed?.length) {
    return bestOf === 1 ? [{ ...EMPTY_SET }] : [{ ...EMPTY_SET }, { ...EMPTY_SET }];
  }
  return parsed.map(([a, b]) => ({ a: String(a), b: String(b) }));
}

function rowsToSets(rows: SetRow[]): number[][] | null {
  const filled = rows.filter((row) => row.a.trim() !== "" || row.b.trim() !== "");
  if (!filled.length) return null;
  const sets: number[][] = [];
  for (const row of filled) {
    if (!/^\d+$/.test(row.a.trim()) || !/^\d+$/.test(row.b.trim())) return null;
    sets.push([Number(row.a), Number(row.b)]);
  }
  return sets;
}

function inferWinnerFromSets(sets: number[][]): "1" | "2" | null {
  let s1 = 0;
  let s2 = 0;
  for (const [a, b] of sets) {
    if (a === b) continue;
    if (a > b) s1 += 1;
    else s2 += 1;
  }
  if (s1 === s2) return null;
  return s1 > s2 ? "1" : "2";
}

function detectBestOf(score?: string): BestOf {
  const parsed = score ? parseScoreDraft(score) : null;
  if (parsed?.length === 1) return 1;
  return 3;
}

function mutationErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message || fallback;
  if (err instanceof TypeError) return "Нет связи с сервером. Проверьте сеть и попробуйте ещё раз.";
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function LiveTournamentDesk({
  tournament,
  confirmedCount,
  playoffEntrants,
  initialMatches,
  initialBracket,
}: {
  tournament: {
    id: string;
    slug: string;
    title: string;
    format: TournamentFormat;
    type: TournamentType;
    status: TournamentStatus;
  };
  confirmedCount: number;
  playoffEntrants: LivePlayoffEntrant[];
  initialMatches: Match[];
  initialBracket: BracketMeta;
}) {
  const [bracket, setBracket] = useState(initialBracket);
  const [status, setStatus] = useState(tournament.status);
  const [stageTab, setStageTab] = useState<StageTab>("groups");
  const [groupSize, setGroupSize] = useState(4);
  const [qualifiers, setQualifiers] = useState(() => normalizeQualifiers(4, undefined));
  const [thirdPlace, setThirdPlace] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bestOf, setBestOf] = useState<BestOf>(3);
  const [setRows, setSetRows] = useState<SetRow[]>([{ ...EMPTY_SET }, { ...EMPTY_SET }]);
  const [winner, setWinner] = useState<"1" | "2">("1");
  const [winnerManual, setWinnerManual] = useState(false);
  const [specialOpen, setSpecialOpen] = useState(false);
  const [rebuildOpen, setRebuildOpen] = useState(false);
  const [rebuildPhrase, setRebuildPhrase] = useState("");
  const [completeOpen, setCompleteOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const {
    matches,
    setMatches,
    tournamentStatus,
    mode: liveMode,
    updatedAt,
  } = useTournamentMatchesLive(
    { kind: "organizer", tournamentId: tournament.id },
    {
      initialMatches,
      enabled: true,
      pauseApply: Boolean(editingId || busy),
    },
  );

  const liveStatus = (tournamentStatus as TournamentStatus) || status;
  const grid = useMemo(
    () => buildLiveGrid(tournament.format, matches, liveStatus),
    [tournament.format, matches, liveStatus],
  );
  const playoffRounds = playoffRoundsFor(grid, tournament.format);
  const editing = matches.find((match) => match.id === editingId) ?? null;
  const locked = hasRecordedResults(matches);
  const isGroups = tournament.format === "groups_playoff";
  const isRoundRobin = tournament.format === "round_robin";
  const isTeams = tournament.type === "teams";
  const showGroups = isGroups || isRoundRobin;
  const phraseOk = rebuildPhrase.trim() === tournament.title || rebuildPhrase.trim() === "ПЕРЕСОБРАТЬ";

  async function reloadBracket() {
    const next = await fetchOrganizerBracket(tournament.id);
    setMatches(next.matches);
    setBracket(next.bracket);
  }

  function openEditor(match: Match) {
    if (!canEnterScore(match)) return;
    const mode = detectBestOf(match.score);
    const rows = scoreTextToRows(match.score, mode);
    const sets = rowsToSets(rows);
    const inferred = sets ? inferWinnerFromSets(sets) : null;
    setEditingId(match.id);
    setBestOf(mode);
    setSetRows(rows);
    setWinner(inferred ?? (match.winner === 2 ? "2" : "1"));
    setWinnerManual(false);
    setSpecialOpen(false);
    setError(null);
    setNotice(null);
  }

  function changeBestOf(mode: BestOf) {
    setBestOf(mode);
    setSetRows((current) => {
      if (mode === 1) return current.length ? [current[0]!] : [{ ...EMPTY_SET }];
      if (current.length >= 2) return current;
      return [...current, { ...EMPTY_SET }];
    });
  }

  function updateSetCell(index: number, side: "a" | "b", value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 2);
    const next = setRows.map((row, i) => (i === index ? { ...row, [side]: digits } : row));
    setSetRows(next);
    if (!winnerManual) {
      const sets = rowsToSets(next);
      const inferred = sets ? inferWinnerFromSets(sets) : null;
      if (inferred) setWinner(inferred);
    }
  }

  async function afterResult(message: string) {
    await reloadBracket();
    setEditingId(null);
    setNotice(message);
  }

  async function saveScore() {
    if (!editing) return;
    const sets = rowsToSets(setRows);
    if (!sets) {
      setError(
        bestOf === 1
          ? "Введите геймы одного сета: два числа (например 6 и 4)."
          : "Заполните геймы по сетам: в каждой строке два числа (например 6 и 4).",
      );
      return;
    }
    if (bestOf === 1 && sets.length !== 1) {
      setError("Для формата «один сет» нужен ровно один сет.");
      return;
    }
    if (bestOf === 3 && sets.length === 1) {
      setError("В формате «до двух побед» одного сета мало — переключите на «один сет» или добавьте сеты.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const updated = await withFreshMatchVersion(editing.id, editing, (fresh) => {
        if (fresh.version === undefined) {
          throw new ApiError(409, "conflict", "Не удалось определить версию матча. Обновите страницу.");
        }
        return submitScore(fresh.id, { sets, version: fresh.version });
      });
      await afterResult(`Счёт «${updated.score ?? ""}» сохранён и сразу виден на публичной странице.`);
    } catch (err) {
      setError(mutationErrorMessage(err, "Не удалось сохранить счёт"));
    } finally {
      setBusy(false);
    }
  }

  async function awardWalkover() {
    if (!editing) return;
    setBusy(true);
    setError(null);
    try {
      await withFreshMatchVersion(editing.id, editing, (fresh) => {
        if (fresh.version === undefined) {
          throw new ApiError(409, "conflict", "Не удалось определить версию матча. Обновите страницу.");
        }
        return walkover(fresh.id, { winnerSide: Number(winner) as 1 | 2, version: fresh.version });
      });
      await afterResult("Техническая победа записана и сразу видна на публичной странице.");
    } catch (err) {
      setError(mutationErrorMessage(err, "Не удалось зафиксировать тех. победу"));
    } finally {
      setBusy(false);
    }
  }

  async function awardRetire() {
    if (!editing) return;
    const sets = rowsToSets(setRows) ?? undefined;
    setBusy(true);
    setError(null);
    try {
      await withFreshMatchVersion(editing.id, editing, (fresh) => {
        if (fresh.version === undefined) {
          throw new ApiError(409, "conflict", "Не удалось определить версию матча. Обновите страницу.");
        }
        return retireMatch(fresh.id, {
          winnerSide: Number(winner) as 1 | 2,
          sets,
          version: fresh.version,
        });
      });
      await afterResult("Отказ записан и сразу виден на публичной странице.");
    } catch (err) {
      setError(mutationErrorMessage(err, "Не удалось зафиксировать отказ"));
    } finally {
      setBusy(false);
    }
  }

  async function awardDq() {
    if (!editing) return;
    setBusy(true);
    setError(null);
    try {
      await withFreshMatchVersion(editing.id, editing, (fresh) => {
        if (fresh.version === undefined) {
          throw new ApiError(409, "conflict", "Не удалось определить версию матча. Обновите страницу.");
        }
        return disqualifyMatch(fresh.id, {
          winnerSide: Number(winner) as 1 | 2,
          version: fresh.version,
        });
      });
      await afterResult("Дисквалификация записана и сразу видна на публичной странице.");
    } catch (err) {
      setError(mutationErrorMessage(err, "Не удалось дисквалифицировать"));
    } finally {
      setBusy(false);
    }
  }

  async function markLive() {
    if (!editing) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await updateSchedule(editing.id, { markLive: true });
      setMatches((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setNotice("Матч на корте.");
    } catch (err) {
      setError(mutationErrorMessage(err, "Не удалось начать матч"));
    } finally {
      setBusy(false);
    }
  }

  async function buildAndPublish() {
    if (matches.length > 0 && !phraseOk) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await generateBracket(tournament.id, {
        thirdPlace: tournament.format === "olympic" ? thirdPlace : false,
        groupSize: tournament.format === "groups_playoff" ? groupSize : undefined,
        qualifiersPerGroup: tournament.format === "groups_playoff" ? qualifiers : undefined,
        seeding: "rating",
      });
      const published = await publishBracket(tournament.id);
      setMatches(result.matches);
      setBracket(published);
      setRebuildOpen(false);
      setRebuildPhrase("");
      setNotice(`Сетка собрана и сразу открыта на сайте: ${result.matches.length} матчей.`);
    } catch (err) {
      setError(mutationErrorMessage(err, "Не удалось собрать сетку"));
    } finally {
      setBusy(false);
    }
  }

  async function pickPlayoffPlayer(match: Match, side: 1 | 2, playerId: string) {
    if (isScored(match) || match.status === "cancelled") return;
    setBusy(true);
    setError(null);
    try {
      const result = await assignPlayoffSlot(tournament.id, {
        matchId: match.id,
        side,
        playerId: playerId || undefined,
      });
      setMatches(result.matches);
      setBracket(result.bracket);
      setNotice(playerId ? "Игрок поставлен в плей-офф." : "Слот плей-офф возвращён к автоматическому выходу.");
    } catch (err) {
      setError(mutationErrorMessage(err, "Не удалось выбрать игрока"));
    } finally {
      setBusy(false);
    }
  }

  async function advanceStatus(next: TournamentStatus, label: string) {
    setBusy(true);
    setError(null);
    try {
      const result = await updateOrganizerTournament(tournament.id, { status: next });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStatus(result.tournament.status);
      setCompleteOpen(false);
      setNotice(label);
    } finally {
      setBusy(false);
    }
  }

  if (isTeams) {
    return (
      <Panel title="Командный турнир" description="Счёт командных встреч ведётся в карточке турнира.">
        <Link href={`/organizer/tournaments/${tournament.id}`} className="btn btn-primary btn-sm">
          Открыть карточку
        </Link>
      </Panel>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-line pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[0.62rem] uppercase tracking-[0.14em] text-ink-muted">
            {FORMAT_LABEL[tournament.format]} · {grid.scoredCount} сыграно · {grid.pendingCount} ждут счёта
          </p>
          <p className="mt-1 text-sm text-ink-soft">
            Нажмите ячейку группы, чтобы внести счёт. В плей-офф сами выберите, кто играет в 1/16, 1/8 и следующих кругах, затем внесите счёт. Результат сразу появляется на публичной странице.
          </p>
          {liveMode === "sse" || liveMode === "poll" ? (
            <p className="mt-2 flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
              <span className="size-1.5 animate-pulse bg-negative" aria-hidden="true" />
              {liveMode === "sse" ? "Онлайн" : "Автообновление"}
              {updatedAt ? (
                <span className="normal-case tracking-normal text-ink-faint">
                  · {new Date(updatedAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </span>
              ) : null}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {liveStatus === "registration_closed" ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busy}
              onClick={() => advanceStatus("live", "Турнир начат.")}
            >
              <Zap className="size-3.5" aria-hidden="true" />
              Начать турнир
            </button>
          ) : null}
          {liveStatus === "live" || liveStatus === "scheduled" ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busy}
              onClick={() => setCompleteOpen(true)}
            >
              <Trophy className="size-3.5" aria-hidden="true" />
              Завершить турнир
            </button>
          ) : null}
          <Link href={`/tournaments/${tournament.slug}`} className="btn btn-primary btn-sm">
            Публичная страница
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {matches.length === 0 ? (
        <Panel
          title="Сетки ещё нет"
          description="Соберите группы или плей-офф здесь. После сохранения сетка сразу появится на сайте."
        >
          <GenerateControls
            format={tournament.format}
            confirmedCount={confirmedCount}
            groupSize={groupSize}
            qualifiers={qualifiers}
            thirdPlace={thirdPlace}
            busy={busy}
            onGroupSize={(size) => {
              setGroupSize(size);
              setQualifiers(normalizeQualifiers(size, undefined));
            }}
            onQualifiers={setQualifiers}
            onThirdPlace={setThirdPlace}
            onGenerate={buildAndPublish}
          />
        </Panel>
      ) : (
        <>
          {showGroups ? (
            <div className="flex gap-4 border-b border-line lg:hidden">
              <button
                type="button"
                className={cn(
                  "pb-2 text-[0.68rem] uppercase tracking-[0.12em]",
                  stageTab === "groups" ? "border-b border-ink text-ink" : "text-ink-muted",
                )}
                onClick={() => setStageTab("groups")}
              >
                Группы
              </button>
              {isGroups ? (
                <button
                  type="button"
                  className={cn(
                    "pb-2 text-[0.68rem] uppercase tracking-[0.12em]",
                    stageTab === "playoff" ? "border-b border-ink text-ink" : "text-ink-muted",
                  )}
                  onClick={() => setStageTab("playoff")}
                >
                  Плей-офф
                </button>
              ) : null}
            </div>
          ) : null}

          {showGroups && (stageTab === "groups" || !isGroups) ? (
            <div className={cn(isGroups && stageTab !== "groups" ? "hidden lg:block" : "")}>
              <Panel
                title={isRoundRobin ? "Круговая таблица" : "Группы"}
                description="Каждый с каждым. Пустая клетка — матч ещё без счёта."
              >
                <div className="grid gap-5 xl:grid-cols-2">
                  {(isRoundRobin && grid.roundRobin ? [grid.roundRobin] : grid.groups).map((group) => (
                    <GroupCrossTable key={group.letter || "rr"} group={group} onOpen={openEditor} matches={matches} />
                  ))}
                </div>
              </Panel>
            </div>
          ) : null}

          {!isRoundRobin ? (
            <div className={cn(isGroups && stageTab !== "playoff" ? "hidden lg:block" : "")}>
              <Panel
                title={isGroups ? "Плей-офф" : "Сетка"}
                description={
                  isGroups
                    ? "Выберите игроков каждого круга сами. Автовыход из группы остаётся подсказкой, его можно заменить. Сыгранный матч не меняется."
                    : "Выберите, кто играет в каждом круге. Сыгранный матч не меняется. Победитель по-прежнему может пройти дальше сам."
                }
              >
                <PlayoffBoard
                  rounds={playoffRounds}
                  entrants={playoffEntrants}
                  busy={busy}
                  tournamentStatus={liveStatus}
                  onOpen={openEditor}
                  onPick={pickPlayoffPlayer}
                />
                {grid.thirdPlace ? (
                  <div className="mt-5">
                    <p className="mb-2 text-[0.66rem] uppercase tracking-[0.12em] text-ink-muted">Матч за 3 место</p>
                    <PlayoffMatchCard
                      match={grid.thirdPlace}
                      entrants={playoffEntrants}
                      busy={busy}
                      tournamentStatus={liveStatus}
                      onOpen={openEditor}
                      onPick={pickPlayoffPlayer}
                    />
                  </div>
                ) : null}
                {grid.lowerRounds.length > 0 ? (
                  <div className="mt-6">
                    <p className="mb-2 text-[0.66rem] uppercase tracking-[0.12em] text-ink-muted">Нижняя сетка</p>
                    <PlayoffBoard
                      rounds={grid.lowerRounds}
                      entrants={playoffEntrants}
                      busy={busy}
                      tournamentStatus={liveStatus}
                      onOpen={openEditor}
                      onPick={pickPlayoffPlayer}
                    />
                  </div>
                ) : null}
                {grid.grandFinal ? (
                  <div className="mt-5">
                    <p className="mb-2 text-[0.66rem] uppercase tracking-[0.12em] text-ink-muted">Гранд-финал</p>
                    <PlayoffMatchCard
                      match={grid.grandFinal}
                      entrants={playoffEntrants}
                      busy={busy}
                      tournamentStatus={liveStatus}
                      onOpen={openEditor}
                      onPick={pickPlayoffPlayer}
                    />
                  </div>
                ) : null}
              </Panel>
            </div>
          ) : null}

          <Panel title="Пересборка сетки" description="Полная пересборка стирает текущую расстановку. Нужна только до первого сыгранного матча.">
            {locked ? (
              <p className="text-sm text-ink-muted">Уже есть сыгранные матчи — пересборка закрыта.</p>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => {
                  setRebuildPhrase("");
                  setRebuildOpen(true);
                }}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Пересобрать сетку
              </button>
            )}
          </Panel>
        </>
      )}

      {bracket.status !== "published" && matches.length > 0 ? (
        <DemoNote>
          Сетка ещё черновик. Первый сохранённый счёт сам откроет её на публичной странице.
        </DemoNote>
      ) : null}
      {error ? <DemoNote className="text-negative">{error}</DemoNote> : null}
      {notice && !error ? <DemoNote>{notice}</DemoNote> : null}

      <Modal
        open={Boolean(editing)}
        title={editing ? `${liveSideName(editing, 1)} — ${liveSideName(editing, 2)}` : "Счёт"}
        onClose={() => setEditingId(null)}
        confirmLabel={busy ? "Сохраняем…" : "Сохранить счёт"}
        onConfirm={saveScore}
        busy={busy}
        className="w-[min(100%,28rem)]"
      >
        {editing ? (
          <div className="space-y-4">
            <p className="text-[0.72rem] text-ink-muted">{editing.stage}</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={cn("btn btn-sm", bestOf === 1 ? "btn-primary" : "btn-secondary")}
                onClick={() => changeBestOf(1)}
              >
                Один сет
              </button>
              <button
                type="button"
                className={cn("btn btn-sm", bestOf === 3 ? "btn-primary" : "btn-secondary")}
                onClick={() => changeBestOf(3)}
              >
                До двух побед
              </button>
            </div>
            <div className="space-y-2">
              {setRows.map((row, index) => (
                <div key={index} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <label className="sr-only" htmlFor={`set-${index}-a`}>
                    Геймы {liveSideName(editing, 1)}, сет {index + 1}
                  </label>
                  <input
                    id={`set-${index}-a`}
                    inputMode="numeric"
                    className="field text-center tabular-nums"
                    value={row.a}
                    onChange={(event) => updateSetCell(index, "a", event.target.value)}
                  />
                  <span className="text-ink-faint">:</span>
                  <label className="sr-only" htmlFor={`set-${index}-b`}>
                    Геймы {liveSideName(editing, 2)}, сет {index + 1}
                  </label>
                  <input
                    id={`set-${index}-b`}
                    inputMode="numeric"
                    className="field text-center tabular-nums"
                    value={row.b}
                    onChange={(event) => updateSetCell(index, "b", event.target.value)}
                  />
                </div>
              ))}
            </div>
            {editing.status === "scheduled" ? (
              <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={markLive}>
                Матч на корте
              </button>
            ) : null}
            <button
              type="button"
              className="text-[0.68rem] uppercase tracking-[0.12em] text-ink-muted"
              onClick={() => setSpecialOpen((open) => !open)}
            >
              {specialOpen ? "Скрыть особые исходы" : "Walkover, отказ, дисквалификация"}
            </button>
            {specialOpen ? (
              <div className="space-y-3 border-t border-line pt-3">
                <div className="grid gap-2">
                  <button
                    type="button"
                    className={cn("btn btn-sm", winner === "1" ? "btn-primary" : "btn-secondary")}
                    onClick={() => {
                      setWinner("1");
                      setWinnerManual(true);
                    }}
                  >
                    Победа: {liveSideName(editing, 1)}
                  </button>
                  <button
                    type="button"
                    className={cn("btn btn-sm", winner === "2" ? "btn-primary" : "btn-secondary")}
                    onClick={() => {
                      setWinner("2");
                      setWinnerManual(true);
                    }}
                  >
                    Победа: {liveSideName(editing, 2)}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={awardWalkover}>
                    Walkover
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={awardRetire}>
                    Отказ
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={awardDq}>
                    Дисквалификация
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={rebuildOpen}
        title="Пересобрать сетку?"
        onClose={() => setRebuildOpen(false)}
        confirmLabel={busy ? "Пересобираем…" : "Пересобрать"}
        onConfirm={phraseOk ? buildAndPublish : undefined}
        busy={busy}
      >
        <p className="text-sm text-ink-soft">
          Текущие матчи будут заменены новой жеребьёвкой. Чтобы подтвердить, введите название турнира или слово
          ПЕРЕСОБРАТЬ.
        </p>
        <GenerateControls
          format={tournament.format}
          confirmedCount={confirmedCount}
          groupSize={groupSize}
          qualifiers={qualifiers}
          thirdPlace={thirdPlace}
          busy={busy}
          hideSubmit
          onGroupSize={(size) => {
            setGroupSize(size);
            setQualifiers(normalizeQualifiers(size, undefined));
          }}
          onQualifiers={setQualifiers}
          onThirdPlace={setThirdPlace}
          onGenerate={buildAndPublish}
        />
        <label className="mt-3 block">
          <span className="field-label">Подтверждение</span>
          <input
            className="field mt-1"
            value={rebuildPhrase}
            onChange={(event) => setRebuildPhrase(event.target.value)}
            autoComplete="off"
          />
        </label>
      </Modal>

      <Modal
        open={completeOpen}
        title="Завершить турнир?"
        onClose={() => setCompleteOpen(false)}
        confirmLabel={busy ? "Завершаем…" : "Завершить"}
        onConfirm={() => advanceStatus("completed", "Турнир завершён, результаты ушли в рейтинг.")}
        busy={busy}
      >
        <p className="text-sm text-ink-soft">
          Несыгранные матчи в рейтинг не попадут. Это действие лучше делать после финала.
        </p>
      </Modal>
    </div>
  );
}

function GenerateControls({
  format,
  confirmedCount,
  groupSize,
  qualifiers,
  thirdPlace,
  busy,
  hideSubmit = false,
  onGroupSize,
  onQualifiers,
  onThirdPlace,
  onGenerate,
}: {
  format: TournamentFormat;
  confirmedCount: number;
  groupSize: number;
  qualifiers: number;
  thirdPlace: boolean;
  busy: boolean;
  hideSubmit?: boolean;
  onGroupSize: (size: number) => void;
  onQualifiers: (value: number) => void;
  onThirdPlace: (value: boolean) => void;
  onGenerate: () => void;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">Подтверждённых участников: {confirmedCount}</p>
      {format === "groups_playoff" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className="field-label">Игроков в группе</span>
            <select className="field mt-1" value={groupSize} onChange={(event) => onGroupSize(Number(event.target.value))}>
              <option value={3}>3</option>
              <option value={4}>4</option>
              <option value={5}>5</option>
            </select>
          </label>
          <label>
            <span className="field-label">Выходят из группы</span>
            <select
              className="field mt-1"
              value={qualifiers}
              onChange={(event) => onQualifiers(Number(event.target.value))}
            >
              {Array.from({ length: groupSize }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}
      {format === "olympic" ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={thirdPlace} onChange={(event) => onThirdPlace(event.target.checked)} />
          Матч за третье место
        </label>
      ) : null}
      {hideSubmit ? null : (
        <button type="button" className="btn btn-primary" disabled={busy || confirmedCount < 2} onClick={onGenerate}>
          <Network className="size-4" aria-hidden="true" />
          {busy ? "Собираем…" : "Собрать сетку и открыть на сайте"}
        </button>
      )}
    </div>
  );
}

function GroupCrossTable({
  group,
  matches,
  onOpen,
}: {
  group: LiveGridGroup;
  matches: Match[];
  onOpen: (match: Match) => void;
}) {
  const byId = new Map(matches.map((match) => [match.id, match]));
  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">{group.name}</h3>
        {group.finished ? (
          <span className="inline-flex items-center gap-1 text-[0.62rem] uppercase tracking-[0.12em] text-positive">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            группа сыграна
          </span>
        ) : null}
      </div>
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <table className="min-w-[28rem] w-full border-collapse text-[0.72rem]">
          <thead>
            <tr className="border-b border-line text-left text-[0.58rem] uppercase tracking-[0.1em] text-ink-muted">
              <th className="sticky left-0 bg-canvas py-2 pr-2 font-medium">Участник</th>
              {group.slots.map((slot) => (
                <th key={slot.key} className="px-1 py-2 text-center font-medium">
                  {slot.code}
                </th>
              ))}
              <th className="px-1 py-2 text-center font-medium">В</th>
              <th className="px-1 py-2 text-center font-medium">О</th>
            </tr>
          </thead>
          <tbody>
            {group.slots.map((slot) => (
              <tr key={slot.key} className="border-b border-divider">
                <th
                  className={cn(
                    "sticky left-0 bg-canvas py-2 pr-2 text-left font-medium",
                    slot.qualifies ? "text-ink" : "text-ink-soft",
                  )}
                >
                  <span className="block max-w-[9.5rem] truncate md:max-w-[12rem]">{slot.tableName}</span>
                </th>
                {slot.cells.map((cell, index) => (
                  <td key={`${slot.key}-${index}`} className="px-0.5 py-1 text-center">
                    <CrossCell
                      cell={cell}
                      label={`${slot.tableName} — ${group.slots[index]?.tableName ?? ""}`}
                      onOpen={() => {
                        const match = cell.matchId ? byId.get(cell.matchId) : undefined;
                        if (match) onOpen(match);
                      }}
                    />
                  </td>
                ))}
                <td className="px-1 py-2 text-center tabular-nums">{slot.wins}</td>
                <td className="px-1 py-2 text-center tabular-nums">{slot.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CrossCell({
  cell,
  label,
  onOpen,
}: {
  cell: LiveGridCell;
  label: string;
  onOpen: () => void;
}) {
  if (cell.result === "self") {
    return <span className="inline-block size-8 bg-ink/10" aria-hidden="true" />;
  }
  if (!cell.playable) {
    return <span className="inline-flex min-h-8 min-w-8 items-center justify-center text-ink-faint">·</span>;
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={cell.text ? `${label}: ${cell.text}` : `Внести счёт: ${label}`}
      className={cn(
        "inline-flex min-h-9 min-w-9 items-center justify-center border px-1 tabular-nums transition-colors",
        cell.result === "win" && "border-positive/40 bg-positive-soft text-positive",
        cell.result === "loss" && "border-line bg-surface text-ink-soft",
        cell.result === "pending" && "border-line-strong bg-surface hover:bg-surface-hover",
      )}
    >
      {cell.text || <ClipboardEdit className="size-3.5 text-ink-muted" aria-hidden="true" />}
    </button>
  );
}

function PlayoffBoard({
  rounds,
  entrants,
  busy,
  tournamentStatus,
  onOpen,
  onPick,
}: {
  rounds: { index: number; label: string; matches: Match[] }[];
  entrants: LivePlayoffEntrant[];
  busy: boolean;
  tournamentStatus?: string;
  onOpen: (match: Match) => void;
  onPick: (match: Match, side: 1 | 2, playerId: string) => void;
}) {
  if (rounds.length === 0) {
    return <p className="text-sm text-ink-muted">Плей-офф появится после сборки сетки.</p>;
  }
  return (
    <div className="flex gap-4 overflow-x-auto pb-2">
      {rounds.map((round) => (
        <div key={round.index} className="min-w-[16.5rem] flex-1">
          <p className="mb-2 text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">{round.label}</p>
          <div className="space-y-2">
            {round.matches.map((match) => (
              <Switchable kind="match" itemKey={match.id} key={match.id}>
              <div>
              <PlayoffMatchCard
                match={match}
                entrants={entrants}
                busy={busy}
                tournamentStatus={tournamentStatus}
                onOpen={onOpen}
                onPick={onPick}
              />
              <OwnerElementSwitch kind="match" itemKey={match.id} label="Матч" />
              </div>
              </Switchable>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function sidePlayerId(match: Match, side: 1 | 2): string {
  const current = side === 1 ? match.side1 : match.side2;
  return current.playerIds[0] ?? "";
}

function PlayoffMatchCard({
  match,
  entrants,
  busy,
  tournamentStatus,
  onOpen,
  onPick,
}: {
  match: Match;
  entrants: LivePlayoffEntrant[];
  busy: boolean;
  tournamentStatus?: string;
  onOpen: (match: Match) => void;
  onPick: (match: Match, side: 1 | 2, playerId: string) => void;
}) {
  const playable = canEnterScore(match);
  const scored = isScored(match);
  const locked = scored || match.status === "cancelled";
  return (
    <div
      className={cn(
        "w-full border px-3 py-2.5 text-left",
        playable ? "border-line bg-surface" : "border-line/70 bg-canvas-deep/40",
        match.status === "live" && "border-negative/50",
      )}
    >
      <p className="text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">
        {match.stage}
        {match.status === "live" && tournamentStatus !== "completed" ? " · идёт" : ""}
      </p>
      {locked ? (
        <>
          <p className={cn("mt-1 truncate text-sm", match.winner === 1 && "font-medium")}>{liveSideName(match, 1)}</p>
          <p className={cn("truncate text-sm", match.winner === 2 && "font-medium")}>{liveSideName(match, 2)}</p>
        </>
      ) : (
        <div className="mt-2 space-y-1.5">
          {([1, 2] as const).map((side) => {
            const bye = side === 1 ? match.side1Bye : match.side2Bye;
            const currentId = sidePlayerId(match, side);
            return (
              <label key={side} className="block">
                <span className="sr-only">
                  Игрок {side} · {match.stage}
                </span>
                <select
                  className="field text-sm"
                  disabled={busy}
                  value={currentId}
                  onChange={(event) => onPick(match, side, event.target.value)}
                >
                  <option value="">{bye ? "Пропуск / авто" : "Автовыход / пусто"}</option>
                  {entrants.map((entrant) => (
                    <option key={`${side}-${entrant.playerId}`} value={entrant.playerId}>
                      {entrant.label}
                    </option>
                  ))}
                </select>
              </label>
            );
          })}
        </div>
      )}
      <button
        type="button"
        disabled={!playable || busy}
        onClick={() => onOpen(match)}
        className="mt-2 text-[0.72rem] tabular-nums text-ink-soft disabled:text-ink-faint"
      >
        {scored ? match.score || "результат есть" : playable ? "внести счёт" : "ждём участников"}
      </button>
    </div>
  );
}
