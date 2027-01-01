"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ChevronDown,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Unlock,
  Users,
} from "lucide-react";
import type { Team, TeamConfig, TeamTie } from "@/lib/types";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";
import {
  addOrganizerTeamMember,
  addTieRubber,
  createOrganizerTeam,
  createOrganizerTeamTie,
  deleteOrganizerTeam,
  generateOrganizerTies,
  listOrganizerTeams,
  listOrganizerTies,
  publishTieLineup,
  removeOrganizerTeamMember,
  resetOrganizerTies,
  saveTieLineup,
  saveTiePairings,
  suggestTiePairings,
  unpublishTieLineup,
  updateOrganizerTeam,
  updateTieSchedule,
  type TiePairingRubber,
} from "@/lib/api/teams";
import { cn, formatDateTime } from "@/lib/utils";
import { hideFinishedTournamentOpenPlaque } from "@/lib/domain";
import { minPlayersToField } from "./TeamConfigEditor";
import { pairingDraftFromRubbers, type PairingDraft } from "./pairingDraft";
import { PlayerPicker } from "./PlayerPicker";

export interface TeamPlayerOption {
  id: string;
  firstName: string;
  lastName: string;
  level: string;
  rating: number;
}

type Draft = Record<number, { playerId: string; partnerId: string }>;

const MATCH_STATUS_LABEL: Record<string, string> = {
  scheduled: "Запланирована",
  live: "Идёт",
  completed: "Завершена",
  cancelled: "Отменена",
  walkover: "Техническая",
  bye: "Пропуск",
};

function playerName(player: { firstName: string; lastName: string }) {
  return `${player.firstName} ${player.lastName}`.trim();
}

function tieStatusClass(status: string) {
  if (status === "live") return "badge badge-negative";
  if (status === "completed") return "badge badge-positive";
  if (status === "cancelled") return "badge badge-negative";
  return "badge badge-neutral";
}

function rubberFinished(status?: string) {
  return status === "completed" || status === "walkover" || status === "bye" || status === "cancelled";
}

export function TeamTournamentManager({
  tournamentId,
  tournamentSlug,
  format,
  config,
  players,
  tournamentStatus,
}: {
  tournamentId: string;
  tournamentSlug: string;
  format: string;
  config: TeamConfig;
  players: TeamPlayerOption[];
  tournamentStatus?: string;
}) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [ties, setTies] = useState<TeamTie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [teamName, setTeamName] = useState("");
  const [teamSeed, setTeamSeed] = useState("");
  const [thirdPlace, setThirdPlace] = useState(false);
  const [expandedTie, setExpandedTie] = useState<string | null>(null);
  const [lineupTeam, setLineupTeam] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [pairingDrafts, setPairingDrafts] = useState<Record<string, PairingDraft>>({});
  const [scheduleDraft, setScheduleDraft] = useState<Record<string, { at: string; court: string }>>({});
  const [customHome, setCustomHome] = useState("");
  const [customAway, setCustomAway] = useState("");
  const [customLabel, setCustomLabel] = useState("Встреча");
  const [liveConfig, setLiveConfig] = useState(config);

  useEffect(() => {
    setLiveConfig(config);
  }, [config]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [teamsResult, tiesResult] = await Promise.all([
      listOrganizerTeams(tournamentId),
      listOrganizerTies(tournamentId),
    ]);
    if (teamsResult.ok) setTeams(teamsResult.teams);
    else setError(teamsResult.error);
    if (tiesResult.ok) {
      setTies(tiesResult.ties);
      setPairingDrafts((prev) => {
        const next = { ...prev };
        const byId = new Map(tiesResult.ties.map((tie) => [tie.id, tie]));
        for (const id of Object.keys(next)) {
          const tie = byId.get(id);
          if (tie) next[id] = pairingDraftFromRubbers(tie.rubbers, next[id]);
        }
        return next;
      });
    } else setError(tiesResult.error);
    setLoading(false);
  }, [tournamentId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onSwitch = () => {
      void load();
    };
    window.addEventListener("otla-switch-change", onSwitch);
    return () => window.removeEventListener("otla-switch-change", onSwitch);
  }, [load]);

  const usedPlayers = useMemo(() => {
    const map = new Map<string, string>();
    for (const team of teams) {
      for (const member of team.members) map.set(member.playerId, team.id);
    }
    return map;
  }, [teams]);

  const availablePlayers = useMemo(
    () => players.filter((player) => !usedPlayers.has(player.id)),
    [players, usedPlayers],
  );

  const requiredPlayers = minPlayersToField(liveConfig);
  const formatSupported = format === "olympic" || format === "round_robin";
  const activeTeams = teams.filter((team) => team.status === "active");

  async function handleCreateTeam(event: React.FormEvent) {
    event.preventDefault();
    if (!teamName.trim() || busy) return;
    setBusy("create-team");
    const result = await createOrganizerTeam(tournamentId, {
      name: teamName.trim(),
      seed: teamSeed ? Number(teamSeed) : undefined,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTeamName("");
    setTeamSeed("");
    await load();
  }

  async function handleDeleteTeam(team: Team) {
    if (!window.confirm(`Удалить команду «${team.name}»?`)) return;
    setBusy(`delete-${team.id}`);
    const result = await deleteOrganizerTeam(team.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function handleAddMember(team: Team, playerId: string, role: "main" | "reserve") {
    if (!playerId) return;
    setBusy(`member-${team.id}`);
    const result = await addOrganizerTeamMember(team.id, { playerId, role });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function handleRemoveMember(team: Team, playerId: string) {
    setBusy(`member-${team.id}`);
    const result = await removeOrganizerTeamMember(team.id, playerId);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function handleWithdraw(team: Team) {
    if (!window.confirm(`Снять команду «${team.name}»? Незавершённые встречи получат техническое поражение.`)) return;
    setBusy(`withdraw-${team.id}`);
    const result = await updateOrganizerTeam(team.id, {
      name: team.name,
      seed: team.seed,
      captainId: team.captainId,
      status: "withdrawn",
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function handleCaptain(team: Team, playerId: string) {
    setBusy(`captain-${team.id}`);
    const result = await updateOrganizerTeam(team.id, {
      name: team.name,
      seed: team.seed,
      captainId: playerId,
      status: team.status,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  async function handleGenerate() {
    if (busy) return;
    setBusy("generate");
    const result = await generateOrganizerTies(tournamentId, thirdPlace);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTies(result.ties);
    setError(null);
  }

  async function handleReset() {
    if (!window.confirm("Сбросить сетку и удалить все созданные мини-матчи?")) return;
    setBusy("reset");
    const result = await resetOrganizerTies(tournamentId);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTies([]);
    setExpandedTie(null);
    setError(null);
  }

  function draftKey(tieId: string, teamId: string) {
    return `${tieId}:${teamId}`;
  }

  function ensureDraft(tie: TeamTie, side: "home" | "away") {
    const team = side === "home" ? tie.homeTeam : tie.awayTeam;
    if (!team) return;
    const key = draftKey(tie.id, team.id);
    if (drafts[key]) return;
    const next: Draft = {};
    for (const rubber of tie.rubbers) {
      const current = side === "home" ? rubber.home : rubber.away;
      next[rubber.position] = {
        playerId: current[0]?.playerId ?? "",
        partnerId: current[1]?.playerId ?? "",
      };
    }
    setDrafts((prev) => ({ ...prev, [key]: next }));
  }

  function ensurePairingDraft(tie: TeamTie) {
    setPairingDrafts((prev) => ({
      ...prev,
      [tie.id]: pairingDraftFromRubbers(tie.rubbers, prev[tie.id]),
    }));
  }

  function openTie(tie: TeamTie) {
    const next = expandedTie === tie.id ? null : tie.id;
    setExpandedTie(next);
    if (next) {
      const side = tie.homeTeam ? "home" : "away";
      const team = side === "home" ? tie.homeTeam : tie.awayTeam;
      setLineupTeam(team?.id ?? null);
      ensureDraft(tie, side);
      ensurePairingDraft(tie);
      setScheduleDraft((prev) => ({
        ...prev,
        [tie.id]: {
          at: tie.scheduledAt ? tie.scheduledAt.slice(0, 16) : prev[tie.id]?.at ?? "",
          court: tie.court ?? "",
        },
      }));
    }
  }

  function selectLineupTeam(tie: TeamTie, teamId: string) {
    setLineupTeam(teamId);
    ensureDraft(tie, teamId === tie.homeTeam?.id ? "home" : "away");
  }

  function updateDraft(tieId: string, teamId: string, position: number, patch: Partial<{ playerId: string; partnerId: string }>) {
    const key = draftKey(tieId, teamId);
    setDrafts((prev) => ({
      ...prev,
      [key]: {
        ...(prev[key] ?? {}),
        [position]: { ...(prev[key]?.[position] ?? { playerId: "", partnerId: "" }), ...patch },
      },
    }));
  }

  function replaceTie(updated: TeamTie) {
    setTies((prev) => prev.map((tie) => (tie.id === updated.id ? updated : tie)));
  }

  async function handleSaveLineup(tie: TeamTie, team: Team, publish: boolean) {
    const draft = drafts[draftKey(tie.id, team.id)];
    if (!draft) return;
    setBusy(`lineup-${tie.id}`);
    const rubbers = tie.rubbers.map((rubber) => {
      const row = draft[rubber.position] ?? { playerId: "", partnerId: "" };
      return {
        position: rubber.position,
        playerId: row.playerId,
        partnerId: row.partnerId || undefined,
      };
    });
    const saved = await saveTieLineup(tie.id, team.id, rubbers);
    if (!saved.ok) {
      setBusy(null);
      setError(saved.error);
      return;
    }
    let updated = saved.tie;
    if (publish) {
      const published = await publishTieLineup(tie.id, team.id);
      if (!published.ok) {
        setBusy(null);
        setError(published.error);
        replaceTie(updated);
        return;
      }
      updated = published.tie;
    }
    setBusy(null);
    replaceTie(updated);
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[draftKey(tie.id, team.id)];
      return next;
    });
    setError(null);
  }

  async function handleUnpublish(tie: TeamTie, team: Team) {
    setBusy(`publish-${tie.id}`);
    const result = await unpublishTieLineup(tie.id, team.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    await load();
  }

  function updatePairingDraft(
    tieId: string,
    position: number,
    patch: Partial<{ homePlayerId: string; homePartnerId: string; awayPlayerId: string; awayPartnerId: string }>,
  ) {
    setPairingDrafts((prev) => ({
      ...prev,
      [tieId]: {
        ...(prev[tieId] ?? {}),
        [position]: {
          ...(prev[tieId]?.[position] ?? {
            homePlayerId: "",
            homePartnerId: "",
            awayPlayerId: "",
            awayPartnerId: "",
          }),
          ...patch,
        },
      },
    }));
  }

  async function handleSavePairings(tie: TeamTie, publish: boolean) {
    const draft = pairingDrafts[tie.id];
    if (!draft) return;
    setBusy(`pairings-${tie.id}`);
    const rubbers: TiePairingRubber[] = tie.rubbers.map((rubber) => {
      const row = draft[rubber.position] ?? {
        homePlayerId: "",
        homePartnerId: "",
        awayPlayerId: "",
        awayPartnerId: "",
      };
      return {
        position: rubber.position,
        homePlayerId: row.homePlayerId,
        homePartnerId: row.homePartnerId || undefined,
        awayPlayerId: row.awayPlayerId,
        awayPartnerId: row.awayPartnerId || undefined,
      };
    });
    const result = await saveTiePairings(tie.id, rubbers, publish);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    replaceTie(result.tie);
    setPairingDrafts((prev) => {
      const next = { ...prev };
      delete next[tie.id];
      return next;
    });
    setError(null);
  }

  async function handleSuggestPairings(tie: TeamTie) {
    setBusy(`suggest-${tie.id}`);
    const result = await suggestTiePairings(tie.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const next: PairingDraft = {};
    for (const rubber of result.rubbers) {
      next[rubber.position] = {
        homePlayerId: rubber.homePlayerId,
        homePartnerId: rubber.homePartnerId ?? "",
        awayPlayerId: rubber.awayPlayerId,
        awayPartnerId: rubber.awayPartnerId ?? "",
      };
    }
    setPairingDrafts((prev) => ({ ...prev, [tie.id]: next }));
    setError(null);
  }

  async function handleCreateCustomTie(event: React.FormEvent) {
    event.preventDefault();
    if (!customHome || !customAway || customHome === customAway || busy) return;
    setBusy("create-tie");
    const result = await createOrganizerTeamTie(tournamentId, {
      homeTeamId: customHome,
      awayTeamId: customAway,
      roundLabel: customLabel.trim() || "Встреча",
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setTies((prev) => [...prev, result.tie]);
    setCustomHome("");
    setCustomAway("");
    setError(null);
  }

  async function handleAddRubber(tie: TeamTie, kind: "singles" | "doubles") {
    if (busy) return;
    setBusy(`add-rubber-${tie.id}`);
    const result = await addTieRubber(tie.id, kind);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    replaceTie(result.tie);
    setLiveConfig((prev) => {
      const count = result.tie.rubbers.filter((item) => item.kind === kind).length;
      const label = kind === "singles" ? `Одиночка ${count}` : `Пара ${count}`;
      const last = result.tie.rubbers[result.tie.rubbers.length - 1];
      return {
        ...prev,
        winTarget: 0,
        rubbers: [
          ...prev.rubbers,
          { kind, label: last?.label || label },
        ],
      };
    });
    setPairingDrafts((prev) => ({
      ...prev,
      [tie.id]: pairingDraftFromRubbers(result.tie.rubbers, prev[tie.id]),
    }));
    setDrafts((prev) => {
      const updated = { ...prev };
      for (const side of [result.tie.homeTeam, result.tie.awayTeam]) {
        if (!side) continue;
        const key = draftKey(tie.id, side.id);
        const current = { ...(updated[key] ?? {}) };
        for (const rubber of result.tie.rubbers) {
          if (current[rubber.position]) continue;
          const players = side.id === result.tie.homeTeam?.id ? rubber.home : rubber.away;
          current[rubber.position] = {
            playerId: players[0]?.playerId ?? "",
            partnerId: players[1]?.playerId ?? "",
          };
        }
        updated[key] = current;
      }
      return updated;
    });
    setError(null);
  }

  async function handleSchedule(tie: TeamTie) {
    const draft = scheduleDraft[tie.id];
    if (!draft) return;
    setBusy(`schedule-${tie.id}`);
    const result = await updateTieSchedule(tie.id, {
      scheduledAt: draft.at ? new Date(draft.at).toISOString() : undefined,
      court: draft.court.trim() || undefined,
      version: tie.version,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    replaceTie(result.tie);
    setError(null);
  }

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

  return (
    <div className="space-y-8">
      {error && (
        <div className="flex items-start gap-2 border border-negative/30 bg-negative/5 px-3 py-2 text-[0.72rem] text-negative">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <section className="border-t border-line">
        <div className="flex flex-wrap items-start justify-between gap-3 py-4">
          <div>
            <h2 className="text-[0.95rem] font-medium text-ink">Команды</h2>
            <p className="mt-1 text-[0.72rem] leading-relaxed text-ink-muted">
              Соберите команды из подтверждённых участников. Число игроков в командах может отличаться.
              Игрок может быть только в одной команде турнира.
            </p>
          </div>
          <span className="text-[0.6rem] uppercase tracking-[0.14em] text-ink-muted">
            {teams.length} команд · в каждой от {liveConfig.rosterMin} до {liveConfig.rosterMax} (составы могут отличаться)
          </span>
        </div>

        <form onSubmit={handleCreateTeam} className="flex flex-wrap items-end gap-2 border-y border-line py-3">
          <label className="block min-w-[12rem] flex-1">
            <span className="field-label">Название команды</span>
            <input
              className="field"
              value={teamName}
              maxLength={80}
              placeholder="Например, «Балтика»"
              onChange={(event) => setTeamName(event.target.value)}
            />
          </label>
          <label className="block w-24">
            <span className="field-label">Посев</span>
            <input
              type="number"
              min={1}
              className="field"
              value={teamSeed}
              placeholder="—"
              onChange={(event) => setTeamSeed(event.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary btn-sm" disabled={!teamName.trim() || busy === "create-team"}>
            {busy === "create-team" ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
            Добавить
          </button>
        </form>

        {teams.length === 0 ? (
          <p className="py-6 text-[0.78rem] text-ink-muted">Команд пока нет. Добавьте первую команду.</p>
        ) : (
          <ul className="divide-y divide-line">
            {teams.map((team) => {
              const short = team.members.length < requiredPlayers;
              return (
                <Switchable kind="team" itemKey={team.id} key={team.id}>
                <li className="py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[0.9rem] font-medium text-ink">{team.name}</span>
                        {team.seed ? <span className="badge badge-neutral text-[0.55rem]">Посев {team.seed}</span> : null}
                        {team.status === "withdrawn" ? <span className="badge badge-negative text-[0.55rem]">Снята</span> : null}
                        {short ? (
                          <span className="badge badge-warning text-[0.55rem]">
                            минимум {requiredPlayers}{" "}
                            {requiredPlayers === 1 ? "игрок" : requiredPlayers < 5 ? "игрока" : "игроков"}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[0.66rem] text-ink-muted">
                        {team.members.length} игроков
                        {team.captainId
                          ? ` · капитан ${playerName(
                              team.members.find((member) => member.playerId === team.captainId) ?? {
                                firstName: "",
                                lastName: "",
                              },
                            ) || "не выбран"}`
                          : " · капитан не назначен"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {team.status === "active" ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm text-ink-muted"
                          onClick={() => void handleWithdraw(team)}
                          disabled={busy === `withdraw-${team.id}`}
                          title="Снять команду с турнира"
                        >
                          Снять
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-ink-muted"
                        onClick={() => void handleDeleteTeam(team)}
                        disabled={busy === `delete-${team.id}` || ties.length > 0}
                        title={ties.length > 0 ? "Сначала сбросьте сетку" : "Удалить команду"}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {team.members.map((member) => (
                      <li key={member.playerId} className="inline-flex items-center gap-1 border border-line bg-surface px-2 py-1 text-[0.68rem]">
                        <button
                          type="button"
                          className={cn(
                            "inline-flex items-center gap-1",
                            team.captainId === member.playerId ? "text-accent" : "text-ink-soft",
                          )}
                          onClick={() => void handleCaptain(team, member.playerId)}
                          title="Назначить капитаном"
                          disabled={busy === `captain-${team.id}`}
                        >
                          <Star className={cn("size-3", team.captainId === member.playerId && "fill-current")} aria-hidden="true" />
                          {playerName(member)}
                        </button>
                        {member.role === "reserve" ? <span className="text-[0.55rem] uppercase text-ink-faint">запас</span> : null}
                        <button
                          type="button"
                          className="ml-0.5 text-ink-faint hover:text-negative"
                          onClick={() => void handleRemoveMember(team, member.playerId)}
                          disabled={busy === `member-${team.id}`}
                          aria-label={`Убрать ${playerName(member)}`}
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <div className="w-full max-w-[18rem]">
                      <PlayerPicker
                        players={availablePlayers}
                        value=""
                        onChange={(playerId) => {
                          if (!playerId) return;
                          void handleAddMember(team, playerId, "main");
                        }}
                        disabled={busy === `member-${team.id}` || availablePlayers.length === 0}
                        placeholder="Добавить игрока…"
                        searchPlaceholder="Фамилия, имя, город, категория…"
                        emptyText={
                          availablePlayers.length === 0
                            ? "Свободных участников нет"
                            : "Игроки не найдены"
                        }
                        ariaLabel={`Добавить игрока в ${team.name}`}
                        triggerClassName="min-h-[36px] text-xs"
                      />
                    </div>
                    <Users className="size-3.5 text-ink-faint" aria-hidden="true" />
                    <span className="text-[0.62rem] text-ink-muted">
                      {availablePlayers.length} свободных участников
                    </span>
                  </div>
                  <OwnerElementSwitch kind="team" itemKey={team.id} label={team.name} />
                </li>
                </Switchable>
              );
            })}
          </ul>
        )}
      </section>

      <section className="border-t border-line">
        <div className="flex flex-wrap items-start justify-between gap-3 py-4">
          <div>
            <h2 className="text-[0.95rem] font-medium text-ink">Сетка командных встреч</h2>
            <p className="mt-1 text-[0.72rem] leading-relaxed text-ink-muted">
              {liveConfig.rubbers.length} мини-матчей в регламенте:{" "}
              {liveConfig.rubbers.map((rubber) => rubber.label).join(", ")}. Победа —{" "}
              {liveConfig.winTarget === 0 ? "после всех мини-матчей" : `до ${liveConfig.winTarget}`}.{" "}
              Геймы: {(liveConfig.gameTarget ?? 0) === 0 ? "полный сет" : `до ${liveConfig.gameTarget}`}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ties.length === 0 ? (
              <>
                <label className="inline-flex items-center gap-1.5 text-[0.68rem] text-ink-muted">
                  <input
                    type="checkbox"
                    className="size-3.5 accent-[var(--color-accent)]"
                    checked={thirdPlace}
                    onChange={(event) => setThirdPlace(event.target.checked)}
                  />
                  Матч за третье место
                </label>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => void handleGenerate()}
                  disabled={busy === "generate" || activeTeams.length < 2 || !formatSupported}
                >
                  {busy === "generate" ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Trophy className="size-3.5" aria-hidden="true" />}
                  Сгенерировать сетку
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()} disabled={loading}>
                  <RefreshCw className={cn("size-3.5", loading && "animate-spin")} aria-hidden="true" />
                  Обновить
                </button>
                <button type="button" className="btn btn-ghost btn-sm text-negative" onClick={() => void handleReset()} disabled={busy === "reset"}>
                  Сбросить
                </button>
              </>
            )}
          </div>
        </div>

        {!formatSupported ? (
          <p className="border-y border-line py-4 text-[0.72rem] leading-relaxed text-ink-muted">
            Для командных турниров сейчас доступны олимпийская и круговая системы. Группы с плей-офф появятся после
            стабилизации первых двух форматов — выберите другой формат в настройках турнира.
          </p>
        ) : null}

        {activeTeams.length >= 2 ? (
          <form onSubmit={handleCreateCustomTie} className="mb-4 flex flex-wrap items-end gap-2 border-y border-line py-3">
            <label className="block min-w-[8rem] flex-1">
              <span className="field-label">Хозяева</span>
              <select className="field" value={customHome} onChange={(event) => setCustomHome(event.target.value)}>
                <option value="">Команда…</option>
                {activeTeams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-[8rem] flex-1">
              <span className="field-label">Гости</span>
              <select className="field" value={customAway} onChange={(event) => setCustomAway(event.target.value)}>
                <option value="">Команда…</option>
                {activeTeams
                  .filter((team) => team.id !== customHome)
                  .map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block w-36">
              <span className="field-label">Подпись</span>
              <input className="field" value={customLabel} maxLength={60} onChange={(event) => setCustomLabel(event.target.value)} />
            </label>
            <button
              type="submit"
              className="btn btn-secondary btn-sm"
              disabled={!customHome || !customAway || customHome === customAway || busy === "create-tie"}
            >
              {busy === "create-tie" ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Plus className="size-3.5" aria-hidden="true" />}
              Добавить встречу
            </button>
          </form>
        ) : null}

        {loading ? (
          <p className="py-6 text-[0.78rem] text-ink-muted">Загружаем команды и встречи…</p>
        ) : ties.length === 0 ? (
          <p className="border-y border-line py-6 text-[0.78rem] text-ink-muted">
            Сетка ещё не создана. Сгенерируйте олимпийскую/круговую или добавьте встречу вручную — организатор сам
            выбирает, кто с кем играет.
          </p>
        ) : (
          <div className="space-y-6">
            {grouped.map(([label, list]) => (
              <div key={label}>
                <h3 className="mb-2 text-[0.6rem] uppercase tracking-[0.16em] text-ink-muted">{label}</h3>
                <ul className="divide-y divide-line border-y border-line">
                  {list.map((tie) => {
                    const isOpen = expandedTie === tie.id;
                    const homePublished = tie.homeLineupPublished;
                    const awayPublished = tie.awayLineupPublished;
                    return (
                      <Switchable kind="team_tie" itemKey={tie.id} key={tie.id}>
                      <li>
                        <button
                          type="button"
                          className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 py-3 text-left transition-colors hover:bg-surface/60"
                          onClick={() => openTie(tie)}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[0.82rem] font-medium text-ink">
                                {tie.homeTeam?.name ?? "Победитель пары"} — {tie.awayTeam?.name ?? "Победитель пары"}
                              </span>
                              {hideFinishedTournamentOpenPlaque(tie.status, tournamentStatus) ? null : (
                                <span className={tieStatusClass(tie.status)}>{MATCH_STATUS_LABEL[tie.status] ?? tie.status}</span>
                              )}
                              {tie.winnerTeamId ? (
                                <span className="text-[0.62rem] text-positive">
                                  Победа: {tie.homeTeam?.id === tie.winnerTeamId ? tie.homeTeam?.name : tie.awayTeam?.name}
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.62rem] text-ink-muted">
                              <span>{tie.scheduledAt ? formatDateTime(tie.scheduledAt) : "Время не назначено"}</span>
                              {tie.court ? <><span className="text-ink-faint">·</span><span>{tie.court}</span></> : null}
                              <span className="text-ink-faint">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Lock className="size-2.5" aria-hidden="true" />
                                хозяева {homePublished ? "сдали" : "не сдали"}
                              </span>
                              <span className="text-ink-faint">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Lock className="size-2.5" aria-hidden="true" />
                                гости {awayPublished ? "сдали" : "не сдали"}
                              </span>
                            </div>
                          </div>
                          <span className="font-display text-xl tabular-nums text-ink">
                            {tie.homePoints}:{tie.awayPoints}
                          </span>
                          <ChevronDown className={cn("size-4 text-ink-faint transition-transform", isOpen && "rotate-180")} aria-hidden="true" />
                        </button>
                        <OwnerElementSwitch
                          kind="team_tie"
                          itemKey={tie.id}
                          label={`${tie.homeTeam?.name ?? "Встреча"} — ${tie.awayTeam?.name ?? ""}`.trim()}
                        />

                        {isOpen ? (
                          <div className="border-t border-line bg-surface/40 px-3 py-4">
                            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
                              <div className="min-w-0 space-y-5">
                                {tie.homeTeam && tie.awayTeam ? (
                                  <PairingsEditor
                                    tie={tie}
                                    homeTeam={teams.find((team) => team.id === tie.homeTeam?.id)}
                                    awayTeam={teams.find((team) => team.id === tie.awayTeam?.id)}
                                    draft={pairingDrafts[tie.id]}
                                    busy={busy === `pairings-${tie.id}` || busy === `suggest-${tie.id}`}
                                    onChange={(position, patch) => updatePairingDraft(tie.id, position, patch)}
                                    onSuggest={() => void handleSuggestPairings(tie)}
                                    onSave={(publish) => void handleSavePairings(tie, publish)}
                                  />
                                ) : (
                                  <p className="text-[0.72rem] text-ink-muted">
                                    Соперник ещё не определён — пары станут доступны после предыдущих встреч.
                                  </p>
                                )}

                                <div>
                                  <span className="field-label">Расстановка по командам</span>
                                  <div className="mt-2 flex flex-wrap items-center gap-2">
                                    {([tie.homeTeam, tie.awayTeam] as const).map((team) =>
                                      team ? (
                                        <button
                                          key={team.id}
                                          type="button"
                                          className={cn(
                                            "btn btn-sm",
                                            lineupTeam === team.id ? "btn-primary" : "btn-secondary",
                                          )}
                                          onClick={() => selectLineupTeam(tie, team.id)}
                                        >
                                          {team.name}
                                          {team.id === tie.homeTeam?.id
                                            ? homePublished
                                              ? " · сдано"
                                              : ""
                                            : awayPublished
                                              ? " · сдано"
                                              : ""}
                                        </button>
                                      ) : null,
                                    )}
                                  </div>
                                  {lineupTeam ? (
                                    <LineupEditor
                                      tie={tie}
                                      team={teams.find((team) => team.id === lineupTeam)}
                                      draft={drafts[draftKey(tie.id, lineupTeam)]}
                                      published={lineupTeam === tie.homeTeam?.id ? homePublished : awayPublished}
                                      busy={busy === `lineup-${tie.id}` || busy === `publish-${tie.id}`}
                                      onChange={(position, patch) => updateDraft(tie.id, lineupTeam, position, patch)}
                                      onSave={(publish) => {
                                        const team = teams.find((item) => item.id === lineupTeam);
                                        if (team) void handleSaveLineup(tie, team, publish);
                                      }}
                                      onUnpublish={() => {
                                        const team = teams.find((item) => item.id === lineupTeam);
                                        if (team) void handleUnpublish(tie, team);
                                      }}
                                    />
                                  ) : null}
                                </div>
                              </div>

                              <div className="space-y-4">
                                <div>
                                  <span className="field-label">Время и корт</span>
                                  <div className="flex flex-wrap gap-2">
                                    <input
                                      type="datetime-local"
                                      className="field min-w-0 flex-1"
                                      value={scheduleDraft[tie.id]?.at ?? ""}
                                      onChange={(event) =>
                                        setScheduleDraft((prev) => ({
                                          ...prev,
                                          [tie.id]: { ...(prev[tie.id] ?? { at: "", court: "" }), at: event.target.value },
                                        }))
                                      }
                                    />
                                    <input
                                      className="field w-24"
                                      placeholder="Корт"
                                      value={scheduleDraft[tie.id]?.court ?? ""}
                                      onChange={(event) =>
                                        setScheduleDraft((prev) => ({
                                          ...prev,
                                          [tie.id]: { ...(prev[tie.id] ?? { at: "", court: "" }), court: event.target.value },
                                        }))
                                      }
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm mt-2"
                                    onClick={() => void handleSchedule(tie)}
                                    disabled={busy === `schedule-${tie.id}`}
                                  >
                                    <Save className="size-3.5" aria-hidden="true" />
                                    Сохранить время
                                  </button>
                                </div>

                                <div>
                                  <span className="field-label">Мини-матчи</span>
                                  <ul className="space-y-1.5">
                                    {tie.rubbers.map((rubber) => (
                                      <li key={rubber.id} className="flex flex-wrap items-center justify-between gap-2 text-[0.68rem]">
                                        <span className="text-ink-soft">{rubber.label}</span>
                                        <span className="text-ink-muted">
                                          {rubber.scoreText ??
                                            (hideFinishedTournamentOpenPlaque(rubber.status ?? "scheduled", tournamentStatus)
                                              ? "—"
                                              : MATCH_STATUS_LABEL[rubber.status ?? "scheduled"])}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => void handleAddRubber(tie, "doubles")}
                                      disabled={busy === `add-rubber-${tie.id}` || tie.rubbers.length >= 32}
                                    >
                                      {busy === `add-rubber-${tie.id}` ? (
                                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                                      ) : (
                                        <Plus className="size-3.5" aria-hidden="true" />
                                      )}
                                      Добавить пару
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-secondary btn-sm"
                                      onClick={() => void handleAddRubber(tie, "singles")}
                                      disabled={busy === `add-rubber-${tie.id}` || tie.rubbers.length >= 32}
                                    >
                                      <Plus className="size-3.5" aria-hidden="true" />
                                      Добавить одиночку
                                    </button>
                                  </div>
                                  <p className="mt-2 text-[0.62rem] leading-relaxed text-ink-muted">
                                    Можно добавлять мини-матчи по ходу встречи и менять состав пар, пока счёт ещё не внесён.
                                  </p>
                                  <Link
                                    href={`/organizer/matches?tournament=${encodeURIComponent(tournamentId)}`}
                                    className="btn btn-secondary btn-sm mt-2 w-full"
                                  >
                                    Внести счёт мини-матчей
                                  </Link>
                                </div>

                                <div className="border-t border-line pt-3 text-[0.62rem] text-ink-muted">
                                  Публичная страница:{" "}
                                  <Link href={`/tournaments/${tournamentSlug}`} className="text-accent hover:underline">
                                    открыть
                                  </Link>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </li>
                      </Switchable>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function PairingsEditor({
  tie,
  homeTeam,
  awayTeam,
  draft,
  busy,
  onChange,
  onSuggest,
  onSave,
}: {
  tie: TeamTie;
  homeTeam?: Team;
  awayTeam?: Team;
  draft?: PairingDraft;
  busy: boolean;
  onChange: (
    position: number,
    patch: Partial<{ homePlayerId: string; homePartnerId: string; awayPlayerId: string; awayPartnerId: string }>,
  ) => void;
  onSuggest: () => void;
  onSave: (publish: boolean) => void;
}) {
  if (!homeTeam || !awayTeam) {
    return <p className="text-[0.72rem] text-ink-muted">Нужны обе команды, чтобы назначить пары.</p>;
  }
  const homeMembers = homeTeam.members;
  const awayMembers = awayTeam.members;
  const openRubbers = tie.rubbers.filter((rubber) => !rubberFinished(rubber.status));
  const ready =
    openRubbers.length > 0 &&
    openRubbers.every((rubber) => {
      const row = draft?.[rubber.position];
      if (!row?.homePlayerId || !row.awayPlayerId) return false;
      if (rubber.kind === "doubles" && (!row.homePartnerId || !row.awayPartnerId)) return false;
      return true;
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="text-[0.82rem] font-medium text-ink">Кто с кем</h4>
          <p className="mt-1 text-[0.66rem] leading-relaxed text-ink-muted">
            Пары не фиксированы: меняйте состав по ходу встречи в любом незавершённом мини-матче. Сыгранные слоты
            остаются как есть.
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onSuggest} disabled={busy || openRubbers.length === 0}>
          {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Sparkles className="size-3.5" aria-hidden="true" />}
          По рейтингу
        </button>
      </div>

      <div className="space-y-3">
        {tie.rubbers.map((rubber) => {
          const position = rubber.position;
          const locked = rubberFinished(rubber.status);
          const row = draft?.[position] ?? {
            homePlayerId: rubber.home[0]?.playerId ?? "",
            homePartnerId: rubber.home[1]?.playerId ?? "",
            awayPlayerId: rubber.away[0]?.playerId ?? "",
            awayPartnerId: rubber.away[1]?.playerId ?? "",
          };
          return (
            <div key={`${tie.id}-pair-${position}`} className="border-t border-line pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[0.68rem] text-ink-muted">{rubber.label}</span>
                <span className="text-[0.6rem] text-ink-faint">
                  {locked
                    ? rubber.scoreText ?? MATCH_STATUS_LABEL[rubber.status ?? "completed"]
                    : "можно менять"}
                </span>
              </div>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <div className="space-y-2">
                  <span className="text-[0.6rem] uppercase tracking-[0.14em] text-ink-faint">{homeTeam.name}</span>
                  <select
                    className="field"
                    value={row.homePlayerId}
                    disabled={locked}
                    onChange={(event) => onChange(position, { homePlayerId: event.target.value })}
                    aria-label={`${rubber.label}: хозяин`}
                  >
                    <option value="">Игрок…</option>
                    {homeMembers.map((member) => (
                      <option key={member.playerId} value={member.playerId}>
                        {playerName(member)} · {Math.round(member.rating)}
                      </option>
                    ))}
                  </select>
                  {rubber.kind === "doubles" ? (
                    <select
                      className="field"
                      value={row.homePartnerId}
                      disabled={locked}
                      onChange={(event) => onChange(position, { homePartnerId: event.target.value })}
                      aria-label={`${rubber.label}: партнёр хозяев`}
                    >
                      <option value="">Партнёр…</option>
                      {homeMembers
                        .filter((member) => member.playerId !== row.homePlayerId)
                        .map((member) => (
                          <option key={member.playerId} value={member.playerId}>
                            {playerName(member)} · {Math.round(member.rating)}
                          </option>
                        ))}
                    </select>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <span className="text-[0.6rem] uppercase tracking-[0.14em] text-ink-faint">{awayTeam.name}</span>
                  <select
                    className="field"
                    value={row.awayPlayerId}
                    disabled={locked}
                    onChange={(event) => onChange(position, { awayPlayerId: event.target.value })}
                    aria-label={`${rubber.label}: гость`}
                  >
                    <option value="">Игрок…</option>
                    {awayMembers.map((member) => (
                      <option key={member.playerId} value={member.playerId}>
                        {playerName(member)} · {Math.round(member.rating)}
                      </option>
                    ))}
                  </select>
                  {rubber.kind === "doubles" ? (
                    <select
                      className="field"
                      value={row.awayPartnerId}
                      disabled={locked}
                      onChange={(event) => onChange(position, { awayPartnerId: event.target.value })}
                      aria-label={`${rubber.label}: партнёр гостей`}
                    >
                      <option value="">Партнёр…</option>
                      {awayMembers
                        .filter((member) => member.playerId !== row.awayPlayerId)
                        .map((member) => (
                          <option key={member.playerId} value={member.playerId}>
                            {playerName(member)} · {Math.round(member.rating)}
                          </option>
                        ))}
                    </select>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onSave(false)} disabled={!ready || busy}>
          {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Save className="size-3.5" aria-hidden="true" />}
          Сохранить пары
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSave(true)} disabled={!ready || busy}>
          <Lock className="size-3.5" aria-hidden="true" />
          Сохранить и показать публично
        </button>
      </div>
    </div>
  );
}

function LineupEditor({
  tie,
  team,
  draft,
  published,
  busy,
  onChange,
  onSave,
  onUnpublish,
}: {
  tie: TeamTie;
  team?: Team;
  draft?: Draft;
  published: boolean;
  busy: boolean;
  onChange: (position: number, patch: Partial<{ playerId: string; partnerId: string }>) => void;
  onSave: (publish: boolean) => void;
  onUnpublish: () => void;
}) {
  if (!team) {
    return <p className="mt-3 text-[0.72rem] text-ink-muted">Выберите команду, чтобы заполнить расстановку.</p>;
  }
  const members = team.members.filter((member) => member.role === "main" || member.role === "reserve");
  const openRubbers = tie.rubbers.filter((rubber) => !rubberFinished(rubber.status));
  const ready =
    openRubbers.length > 0 &&
    openRubbers.every((rubber) => {
      const row = draft?.[rubber.position];
      if (!row?.playerId) return false;
      if (rubber.kind === "doubles" && !row.partnerId) return false;
      return true;
    });

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.72rem] text-ink-muted">
          Расстановка «{team.name}».{" "}
          {published
            ? "Опубликована для публичной страницы — снимите публикацию или правьте пары выше."
            : "Можно менять открытые мини-матчи."}
        </p>
        {published ? (
          <button type="button" className="btn btn-ghost btn-sm text-ink-muted" onClick={onUnpublish} disabled={busy}>
            <Unlock className="size-3.5" aria-hidden="true" />
            Снять публикацию
          </button>
        ) : null}
      </div>

      <div className="space-y-2">
        {tie.rubbers.map((rubber) => {
          const position = rubber.position;
          const locked = published || rubberFinished(rubber.status);
          const sidePlayers = team.id === tie.homeTeam?.id ? rubber.home : rubber.away;
          const row = draft?.[position] ?? {
            playerId: sidePlayers[0]?.playerId ?? "",
            partnerId: sidePlayers[1]?.playerId ?? "",
          };
          return (
            <div key={`${tie.id}-${position}`} className="grid gap-2 sm:grid-cols-[7rem_1fr_1fr]">
              <span className="self-center text-[0.68rem] text-ink-muted">{rubber.label}</span>
              <select
                className="field"
                value={row.playerId}
                disabled={locked}
                onChange={(event) => onChange(position, { playerId: event.target.value })}
                aria-label={`${rubber.label}: игрок`}
              >
                <option value="">Игрок…</option>
                {members.map((member) => (
                  <option key={member.playerId} value={member.playerId}>
                    {playerName(member)}
                  </option>
                ))}
              </select>
              {rubber.kind === "doubles" ? (
                <select
                  className="field"
                  value={row.partnerId}
                  disabled={locked}
                  onChange={(event) => onChange(position, { partnerId: event.target.value })}
                  aria-label={`${rubber.label}: партнёр`}
                >
                  <option value="">Партнёр…</option>
                  {members
                    .filter((member) => member.playerId !== row.playerId)
                    .map((member) => (
                      <option key={member.playerId} value={member.playerId}>
                        {playerName(member)}
                      </option>
                    ))}
                </select>
              ) : (
                <span className="hidden sm:block" />
              )}
            </div>
          );
        })}
      </div>

      {!published ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onSave(false)} disabled={!ready || busy}>
            {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Save className="size-3.5" aria-hidden="true" />}
            Сохранить расстановку
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSave(true)} disabled={!ready || busy}>
            <Lock className="size-3.5" aria-hidden="true" />
            Сохранить и показать публично
          </button>
        </div>
      ) : null}
    </div>
  );
}
