"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from "lucide-react";
import type { CategorySlug, RegistrationStatus, TournamentStatus } from "@/lib/types";
import {
  addOrganizerRegistration,
  hardRemoveOrganizerRegistration,
  updateOrganizerRegistrationPair,
  updateOrganizerRegistrationStatus,
  updateOrganizerTournament,
  fetchOrganizerTournament,
} from "@/lib/api/tournaments";
import { fetchOrganizerPlayersList } from "@/lib/api/organizer-ratings";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { useSwitchLive } from "./OwnerSwitchProvider";
import { REGISTRATION_STATUS_LABEL, FORMAT_LABEL, STATUS_BY_VALUE } from "@/lib/domain";
import { cn, formatDateTime, formatMoney, formatRating } from "@/lib/utils";
import { uuidsEqual } from "@/lib/uuid";
import { CategoryBadge, StatusPill } from "@/components/ui/Badges";
import { Avatar } from "@/components/ui/Avatar";
import { PlayerMini } from "@/components/domain/PlayerMini";
import { DemoNote, MiniLabel, Panel } from "./OrganizerUI";
import { PlayerPicker } from "./PlayerPicker";

type ClubPlayerOption = {
  id: string;
  firstName: string;
  lastName: string;
  level: string;
  isPlaceholder: boolean;
  userStatus: string;
  city?: string;
  email?: string;
  phone?: string;
  rating?: number;
};

function idEquals(a: string | undefined, b: string | undefined) {
  return Boolean(a && b && uuidsEqual(a, b));
}

function clubPlayerFromRow(row: {
  id: string;
  first_name: string;
  last_name: string;
  level: string;
  is_placeholder?: boolean;
  user_status?: string;
  city?: string;
  email?: string;
  phone?: string | null;
  rating?: number;
}): ClubPlayerOption {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    level: row.level,
    isPlaceholder: Boolean(row.is_placeholder),
    userStatus: row.user_status ?? "approved",
    city: row.city || undefined,
    email: row.email || undefined,
    phone: row.phone ?? undefined,
    rating: row.rating,
  };
}

/* ───────────────────────────── status panel ──────────────────────────────── */

const NEXT_ACTION: Partial<
  Record<TournamentStatus, { next: TournamentStatus; label: string; hint: string }>
> = {
  draft: { next: "registration_soon", label: "Опубликовать анонс", hint: "Турнир появится на сайте" },
  registration_soon: { next: "registration_open", label: "Открыть регистрацию", hint: "Игроки смогут подавать заявки" },
  registration_open: { next: "registration_closed", label: "Закрыть регистрацию", hint: "Заявки больше не принимаются" },
  registration_closed: { next: "live", label: "Начать турнир", hint: "Матчи станут активными" },
  scheduled: { next: "completed", label: "Завершить турнир", hint: "Рейтинг только по сыгранным матчам" },
  live: { next: "completed", label: "Завершить турнир", hint: "Результаты уйдут в рейтинг" },
};

export function TournamentStatusPanel({
  status: initialStatus,
  tournament,
  participantCount,
  matchCount,
}: {
  status: TournamentStatus;
  tournament: { id: string; slug: string; title: string; format: string; startsAt: string; registrationClosesAt: string };
  participantCount: number;
  matchCount: number;
}) {
  const [status, setStatus] = useState<TournamentStatus>(initialStatus);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const action = NEXT_ACTION[status];

  async function advance() {
    if (!action) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await updateOrganizerTournament(tournament.id, { status: action.next });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setStatus(result.tournament.status);
    setNotice(`${action.label}. Новый статус: «${STATUS_BY_VALUE[result.tournament.status].label}».`);
  }

  const checklist = [
    { label: "Карточка и регламент заполнены", done: true },
    { label: "Участники добавлены", done: participantCount > 0 },
    { label: "Матчи в расписании", done: matchCount > 0 },
    { label: "Регистрация закрыта", done: ["registration_closed", "scheduled", "live", "completed"].includes(status) },
  ];

  return (
    <Panel title="Статус турнира" description="Управляйте жизненным циклом соревнования">
      <StatusPill status={status} />
      <div className="mt-4 space-y-2 border-t border-line pt-4 text-[0.7rem] text-ink-muted">
        <p className="flex justify-between gap-2">
          <span>Старт</span>
          <span className="text-ink">{formatDateTime(tournament.startsAt)}</span>
        </p>
        <p className="flex justify-between gap-2">
          <span>Дедлайн</span>
          <span className="text-ink">{formatDateTime(tournament.registrationClosesAt)}</span>
        </p>
        <p className="flex justify-between gap-2">
          <span>Формат</span>
          <span className="text-ink">{FORMAT_LABEL[tournament.format as keyof typeof FORMAT_LABEL]}</span>
        </p>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <MiniLabel>Готовность</MiniLabel>
        <ul className="mt-2 space-y-1.5">
          {checklist.map((item) => (
            <li key={item.label} className="flex items-center gap-2 text-[0.68rem]">
              <span
                className={cn(
                  "grid size-4 shrink-0 place-items-center border",
                  item.done ? "border-positive text-positive" : "border-line text-ink-faint",
                )}
              >
                <Check className="size-2.5" aria-hidden="true" />
              </span>
              <span className={item.done ? "text-ink-soft" : "text-ink-muted"}>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 space-y-2">
        {action && (
          <button type="button" className="btn btn-primary w-full" onClick={advance} disabled={busy}>
            {busy ? "Сохранение…" : action.label}
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        )}
        {status === "completed" && (
          <p className="border-y border-line py-2 text-center text-[0.68rem] text-positive">
            Турнир завершён, результаты опубликованы
          </p>
        )}
        <Link href={`/tournaments/${tournament.slug}`} className="btn btn-secondary w-full">
          Публичная страница
        </Link>
      </div>

      {notice && (
        <p role="status" className="mt-3 border border-accent-line bg-accent-soft px-3 py-2 text-[0.7rem] text-accent-strong">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 border border-negative/40 px-3 py-2 text-[0.7rem] text-negative">
          {error}
        </p>
      )}
    </Panel>
  );
}

/* ─────────────────────────── participants manager ───────────────────────── */

export interface ManageParticipant {
  registrationId: string;
  playerId: string;
  firstName: string;
  lastName: string;
  slug: string;
  category: CategorySlug;
  rating: number;
  status: RegistrationStatus;
  seed?: number;
  partnerId?: string;
  partnerName?: string;
  partnerFirstName?: string;
  partnerLastName?: string;
  partnerSlug?: string;
  partnerCategory?: CategorySlug;
  partnerRating?: number;
  lookingForPartner?: boolean;
  registeredAt: string;
}

const TONE: Record<RegistrationStatus, string> = {
  confirmed: "badge-positive",
  pending: "badge-warning",
  waitlist: "badge-neutral",
  cancelled: "badge-negative",
  rejected: "badge-negative",
};

const TABS: { value: "all" | RegistrationStatus; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "confirmed", label: "Подтверждены" },
  { value: "pending", label: "На подтверждении" },
  { value: "waitlist", label: "Лист ожидания" },
  { value: "cancelled", label: "Отменены" },
  { value: "rejected", label: "Отклонены" },
];

export function ParticipantsManager({
  tournamentId,
  tournamentSlug,
  tournamentTitle,
  participants,
  maxParticipants,
  entryFee,
  isPairs = false,
}: {
  tournamentId: string;
  tournamentSlug: string;
  tournamentTitle: string;
  participants: ManageParticipant[];
  maxParticipants: number;
  entryFee: number;
  isPairs?: boolean;
}) {
  const live = useSwitchLive();
  const [people, setPeople] = useState(participants);
  const [statuses, setStatuses] = useState<Record<string, RegistrationStatus>>({});
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]["value"]>("all");
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [clubPlayers, setClubPlayers] = useState<ClubPlayerOption[]>([]);
  const [playersLoading, setPlayersLoading] = useState(false);
  const [playersError, setPlayersError] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [selectedPartnerId, setSelectedPartnerId] = useState("");
  const [addLooking, setAddLooking] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingPairId, setEditingPairId] = useState<string | null>(null);
  const [editPartnerId, setEditPartnerId] = useState("");
  const [editLooking, setEditLooking] = useState(false);

  const rows = useMemo(
    () =>
      people
        .filter((participant) => !removedIds.includes(participant.registrationId))
        .filter((participant) => !live.isHidden("registration", participant.registrationId))
        .map((participant) => ({
          ...participant,
          status: statuses[participant.registrationId] ?? participant.status,
        })),
    [people, removedIds, statuses, live],
  );

  useEffect(() => {
    setPeople(participants);
  }, [participants]);

  async function reloadPeople() {
    const data = await fetchOrganizerTournament(tournamentId);
    if (!data) return;
    setPeople(
      data.registrations.map((entry) => ({
        registrationId: entry.id,
        playerId: entry.playerId,
        firstName: entry.player?.firstName ?? "",
        lastName: entry.player?.lastName ?? "",
        slug: entry.player?.slug ?? entry.playerId,
        category: entry.player?.category ?? "futures",
        rating: entry.player?.rating ?? 0,
        status: entry.status,
        seed: entry.seed,
        partnerId: entry.partnerId,
        partnerName: entry.partner ? `${entry.partner.firstName} ${entry.partner.lastName}` : undefined,
        partnerFirstName: entry.partner?.firstName,
        partnerLastName: entry.partner?.lastName,
        partnerSlug: entry.partner?.slug,
        partnerCategory: entry.partner?.category,
        partnerRating: entry.partner?.rating,
        lookingForPartner: entry.lookingForPartner,
        registeredAt: entry.registeredAt,
      })),
    );
  }

  const activePlayerIds = useMemo(() => {
    const ids = new Set<string>();
    for (const row of rows) {
      if (row.status === "confirmed" || row.status === "pending" || row.status === "waitlist") {
        ids.add(row.playerId);
        if (row.partnerId) ids.add(row.partnerId);
      }
    }
    return ids;
  }, [rows]);

  const availablePlayers = useMemo(() => {
    return clubPlayers
      .filter((player) => player.userStatus === "approved" && !activePlayerIds.has(player.id))
      .sort((a, b) => {
        if (a.isPlaceholder !== b.isPlaceholder) return a.isPlaceholder ? -1 : 1;
        return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, "ru");
      });
  }, [activePlayerIds, clubPlayers]);

  const partnerCandidatesFor = useMemo(() => {
    return (excludePlayerId: string, keepPartnerId?: string) => {
      return clubPlayers
        .filter((player) => player.userStatus === "approved")
        .filter((player) => !uuidsEqual(player.id, excludePlayerId))
        .filter(
          (player) =>
            !activePlayerIds.has(player.id) ||
            (keepPartnerId ? uuidsEqual(player.id, keepPartnerId) : false),
        )
        .sort((a, b) =>
          `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, "ru"),
        );
    };
  }, [activePlayerIds, clubPlayers]);

  useEffect(() => {
    // Do not put playersLoading in deps: setPlayersLoading(true) would re-run
    // this effect, cancel the in-flight fetch, and leave "Загрузка…" forever.
    if (!addOpen || clubPlayers.length > 0) return;
    let cancelled = false;
    setPlayersLoading(true);
    setPlayersError(null);
    void fetchOrganizerPlayersList()
      .then((rows) => {
        if (cancelled) return;
        setClubPlayers(rows.map(clubPlayerFromRow));
      })
      .catch(() => {
        if (!cancelled) setPlayersError("Не удалось загрузить игроков");
      })
      .finally(() => {
        if (!cancelled) setPlayersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [addOpen, clubPlayers.length]);

  const filtered = rows.filter((row) => {
    const needle = query.trim().toLowerCase();
    const hay = `${row.firstName} ${row.lastName} ${row.partnerName ?? ""}`.toLowerCase();
    return (tab === "all" || row.status === tab) && (needle ? hay.includes(needle) : true);
  });

  const confirmed = rows.filter((row) => row.status === "confirmed").length;
  const pending = rows.filter((row) => row.status === "pending").length;
  const waitlist = rows.filter((row) => row.status === "waitlist").length;
  const full = confirmed >= maxParticipants;

  async function setStatus(row: ManageParticipant, status: RegistrationStatus) {
    if (busyId) return;
    setBusyId(row.registrationId);
    setNotice(null);
    setError(null);
    const result = await updateOrganizerRegistrationStatus(tournamentId, row.registrationId, status);
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setStatuses((prev) => ({ ...prev, [row.registrationId]: result.status }));
    setNotice(`${row.firstName} ${row.lastName}: ${REGISTRATION_STATUS_LABEL[result.status]}`);
  }

  async function hardRemove(row: ManageParticipant) {
    if (busyId) return;
    const pairHint = row.partnerName ? ` (пара с ${row.partnerName})` : "";
    if (
      !window.confirm(
        `Удалить заявку ${row.firstName} ${row.lastName}${pairHint} из турнира?\n\nЗаявка исчезнет полностью, не в лист ожидания. Действие необратимо.`,
      )
    ) {
      return;
    }
    setBusyId(row.registrationId);
    setNotice(null);
    setError(null);
    const result = await hardRemoveOrganizerRegistration(tournamentId, row.registrationId);
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setRemovedIds((current) => [...current, row.registrationId]);
    setNotice(`${row.firstName} ${row.lastName}: удалён из турнира`);
  }

  async function addPlayer(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedPlayerId || adding) return;
    if (isPairs && !addLooking && !selectedPartnerId) {
      setError("Для парного турнира выберите партнёра или отметьте «ищу партнёра»");
      return;
    }
    setAdding(true);
    setNotice(null);
    setError(null);
    const selected = clubPlayers.find((player) => player.id === selectedPlayerId);
    const result = await addOrganizerRegistration(tournamentId, {
      playerId: selectedPlayerId,
      partnerId: isPairs && !addLooking ? selectedPartnerId : undefined,
      lookingForPartner: isPairs ? addLooking : false,
    });
    setAdding(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const name = selected ? `${selected.firstName} ${selected.lastName}` : "Игрок";
    setNotice(`${name}: добавлен · ${REGISTRATION_STATUS_LABEL[result.status]}`);
    setSelectedPlayerId("");
    setSelectedPartnerId("");
    setAddLooking(false);
    setAddOpen(false);
    await reloadPeople();
  }

  function openPairEditor(row: ManageParticipant) {
    setEditingPairId(row.registrationId);
    setEditPartnerId(row.partnerId ?? "");
    setEditLooking(Boolean(row.lookingForPartner) && !row.partnerId);
    setError(null);
    setNotice(null);
    if (clubPlayers.length === 0) {
      setPlayersLoading(true);
      void fetchOrganizerPlayersList()
        .then((rows) => {
          setClubPlayers(rows.map(clubPlayerFromRow));
        })
        .catch(() => setPlayersError("Не удалось загрузить игроков"))
        .finally(() => setPlayersLoading(false));
    }
  }

  async function savePair(row: ManageParticipant) {
    if (busyId) return;
    if (!editLooking && !editPartnerId) {
      setError("Укажите партнёра или отметьте «ищу партнёра»");
      return;
    }
    setBusyId(row.registrationId);
    setError(null);
    setNotice(null);
    const result = await updateOrganizerRegistrationPair(tournamentId, row.registrationId, {
      partnerId: editLooking ? undefined : editPartnerId,
      lookingForPartner: editLooking,
    });
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEditingPairId(null);
    setNotice(`${row.firstName} ${row.lastName}: пара обновлена`);
    await reloadPeople();
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-3 border-b border-line py-3">
        <div className="no-scrollbar flex flex-1 flex-wrap gap-x-5 gap-y-2 overflow-x-auto">
          {TABS.map((item) => {
            const count = item.value === "all" ? rows.length : rows.filter((row) => row.status === item.value).length;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setTab(item.value)}
                className={cn(
                  "inline-flex shrink-0 items-baseline gap-1.5 text-[0.64rem] uppercase tracking-[0.12em] transition-colors",
                  tab === item.value
                    ? "text-ink underline decoration-1 underline-offset-[6px]"
                    : "text-ink-muted hover:text-ink",
                )}
              >
                {item.label}
                <span className="text-[0.55rem] tabular-nums text-ink-faint">{count}</span>
              </button>
            );
          })}
        </div>
        <label className="relative block w-full sm:w-52">
          <span className="sr-only">Поиск игрока</span>
          <Search className="pointer-events-none absolute left-0 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
          <input
            className="field min-h-[32px] border-0 border-b border-line bg-transparent pl-5 text-xs focus:border-ink"
            placeholder="Найти игрока"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button
          type="button"
          className={cn("btn btn-sm", addOpen ? "btn-primary" : "btn-secondary")}
          onClick={() => {
            setAddOpen((open) => !open);
            setError(null);
            setNotice(null);
          }}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          {isPairs ? "Добавить пару" : "Добавить в турнир"}
        </button>
      </div>

      {addOpen && (
        <form onSubmit={addPlayer} className="space-y-3 border-b border-line px-1 py-4 sm:px-2">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[12rem] flex-1">
              <PlayerPicker
                label={isPairs ? "Игрок 1" : "Игрок платформы / заготовка"}
                players={availablePlayers}
                value={selectedPlayerId}
                onChange={(playerId) => {
                  setSelectedPlayerId(playerId);
                  if (idEquals(playerId, selectedPartnerId)) setSelectedPartnerId("");
                }}
                disabled={playersLoading || adding || availablePlayers.length === 0}
                placeholder={
                  playersLoading
                    ? "Загрузка…"
                    : availablePlayers.length === 0
                      ? "Нет доступных игроков"
                      : "Выберите игрока"
                }
                emptyText={availablePlayers.length === 0 ? "Нет доступных игроков" : "Игроки не найдены"}
                searchPlaceholder="Фамилия, имя, город, категория…"
                clearLabel={selectedPlayerId ? "Сбросить выбор" : undefined}
              />
            </div>
            {isPairs && !addLooking ? (
              <div className="min-w-[12rem] flex-1">
                <PlayerPicker
                  label="Игрок 2 (партнёр)"
                  players={partnerCandidatesFor(selectedPlayerId)}
                  value={selectedPartnerId}
                  onChange={setSelectedPartnerId}
                  disabled={playersLoading || adding || !selectedPlayerId}
                  placeholder={
                    playersLoading
                      ? "Загрузка…"
                      : !selectedPlayerId
                        ? "Сначала выберите игрока 1"
                        : "Выберите партнёра"
                  }
                  emptyText="Партнёры не найдены"
                  searchPlaceholder="Фамилия, имя, город, категория…"
                  clearLabel={selectedPartnerId ? "Сбросить выбор" : undefined}
                />
              </div>
            ) : null}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={
                !selectedPlayerId ||
                adding ||
                playersLoading ||
                (isPairs && !addLooking && !selectedPartnerId)
              }
            >
              {adding ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
              {adding ? "Добавление…" : isPairs ? "Добавить пару" : "Добавить"}
            </button>
          </div>
          {isPairs ? (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-soft">
              <input
                type="checkbox"
                checked={addLooking}
                onChange={(event) => {
                  setAddLooking(event.target.checked);
                  if (event.target.checked) setSelectedPartnerId("");
                }}
                className="size-3.5 accent-[var(--color-ink)]"
              />
              Ищу партнёра (без второго игрока)
            </label>
          ) : null}
          <p className="text-[0.64rem] leading-relaxed text-ink-muted">
            {isPairs
              ? "Вместимость считается в парах. Без партнёра заявка остаётся в пуле «ищу партнёра» и не попадёт в сетку."
              : "Участник попадёт в основной состав (или лист ожидания, если мест нет). Саморегистрация не нужна."}
          </p>
          {playersError && (
            <p role="alert" className="text-[0.7rem] text-negative">
              {playersError}
            </p>
          )}
        </form>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-1 border-b border-line py-2.5 text-[0.64rem] text-ink-muted">
        <span>
          Основной состав: <span className="tabular-nums text-ink">{confirmed}/{maxParticipants}</span>
          {full && <span className="ml-1 text-warning">· мест нет</span>}
        </span>
        <span>Ожидают: <span className="tabular-nums text-ink">{pending}</span></span>
        <span>Лист ожидания: <span className="tabular-nums text-ink">{waitlist}</span></span>
        <span className="ml-auto">
          Собрано взносов:{" "}
          <span className="tabular-nums text-ink">
            {formatMoney(confirmed * entryFee * (isPairs ? 2 : 1))}
          </span>
          {isPairs ? (
            <span className="ml-1 text-ink-faint">({formatMoney(entryFee)} с человека, пара — {formatMoney(entryFee * 2)})</span>
          ) : (
            <span className="ml-1 text-ink-faint">({formatMoney(entryFee)} за участника)</span>
          )}
        </span>
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="data-table min-w-[820px]">
          <thead>
            <tr>
              <th className="w-10">#</th>
              <th>Игрок</th>
              <th>Категория</th>
              <th className="text-right">Рейтинг</th>
              <th>Партнёр</th>
              <th>Подана</th>
              <th>Статус</th>
              <th className="text-right">Действия</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, index) => (
              <tr key={row.playerId}>
                <td className="text-[0.66rem] tabular-nums text-ink-faint">
                  {row.seed ?? index + 1}
                </td>
                <td>
                  <Link href={`/players/${row.slug}`} className="group flex items-center gap-2.5">
                    <Avatar firstName={row.firstName} lastName={row.lastName} size="sm" />
                    <span>
                      <span className="block text-[0.78rem] font-medium text-ink transition-opacity group-hover:opacity-60">{row.firstName} {row.lastName}</span>
                      <span className="block text-[0.6rem] text-ink-faint">{row.playerId}</span>
                    </span>
                  </Link>
                </td>
                <td><CategoryBadge category={row.category} withName={false} /></td>
                <td className="text-right text-[0.72rem] tabular-nums">{formatRating(row.rating)}</td>
                <td className="text-[0.7rem] text-ink-soft">
                  {isPairs && editingPairId === row.registrationId ? (
                    <div className="min-w-[12rem] space-y-2 py-1">
                      <label className="flex items-center gap-2 text-[0.64rem]">
                        <input
                          type="checkbox"
                          checked={editLooking}
                          onChange={(event) => {
                            setEditLooking(event.target.checked);
                            if (event.target.checked) setEditPartnerId("");
                          }}
                          className="size-3.5 accent-[var(--color-ink)]"
                        />
                        Ищу партнёра
                      </label>
                      {!editLooking ? (
                        <PlayerPicker
                          players={partnerCandidatesFor(row.playerId, row.partnerId)}
                          value={editPartnerId}
                          onChange={setEditPartnerId}
                          disabled={playersLoading || busyId === row.registrationId}
                          placeholder="Выберите партнёра"
                          searchPlaceholder="Фамилия, имя, город, категория…"
                          emptyText="Партнёры не найдены"
                          ariaLabel={`Партнёр для ${row.firstName} ${row.lastName}`}
                          triggerClassName="min-h-[32px] text-xs"
                          clearLabel={editPartnerId ? "Сбросить выбор" : undefined}
                        />
                      ) : null}
                      <div className="flex gap-1">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={busyId === row.registrationId}
                          onClick={() => void savePair(row)}
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          disabled={busyId === row.registrationId}
                          onClick={() => setEditingPairId(null)}
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : row.partnerId && (row.partnerFirstName || row.partnerName) ? (
                    <PlayerMini
                      player={{
                        id: row.partnerId,
                        firstName: row.partnerFirstName || row.partnerName || "",
                        lastName: row.partnerLastName || "",
                        slug: row.partnerSlug,
                        category: row.partnerCategory,
                        rating: row.partnerRating,
                      }}
                    />
                  ) : row.lookingForPartner ? (
                    <span className="text-warning">ищу партнёра</span>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="whitespace-nowrap text-[0.66rem] text-ink-muted">
                  {new Date(row.registeredAt).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" })}
                </td>
                <td>
                  <span className={cn("badge", TONE[row.status])}>{REGISTRATION_STATUS_LABEL[row.status]}</span>
                </td>
                <td>
                  <div className="flex justify-end gap-1">
                    {isPairs &&
                    row.status !== "cancelled" &&
                    row.status !== "rejected" &&
                    editingPairId !== row.registrationId ? (
                      <button
                        type="button"
                        disabled={busyId === row.registrationId}
                        className="grid size-7 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
                        title="Собрать / изменить пару"
                        aria-label={`Изменить пару ${row.firstName} ${row.lastName}`}
                        onClick={() => openPairEditor(row)}
                      >
                        <Users className="size-3.5" />
                      </button>
                    ) : null}
                    {row.status !== "confirmed" && (
                      <button
                        type="button"
                        disabled={busyId === row.registrationId}
                        className="grid size-7 place-items-center border border-line text-positive transition-colors hover:border-positive disabled:opacity-40"
                        title="Подтвердить"
                        aria-label={`Подтвердить ${row.firstName} ${row.lastName}`}
                        onClick={() => void setStatus(row, "confirmed")}
                      >
                        <UserCheck className="size-3.5" />
                      </button>
                    )}
                    {row.status === "confirmed" && (
                      <button
                        type="button"
                        disabled={busyId === row.registrationId}
                        className="grid size-7 place-items-center border border-line text-ink-muted transition-colors hover:border-line-strong hover:text-ink disabled:opacity-40"
                        title="Перевести в лист ожидания"
                        aria-label={`Перевести ${row.firstName} ${row.lastName} в лист ожидания`}
                        onClick={() => void setStatus(row, "waitlist")}
                      >
                        <Clock className="size-3.5" />
                      </button>
                    )}
                    {row.status !== "rejected" && row.status !== "cancelled" ? (
                      <button
                        type="button"
                        disabled={busyId === row.registrationId}
                        className="grid size-7 place-items-center border border-line text-negative transition-colors hover:border-negative disabled:opacity-40"
                        title="Отклонить заявку"
                        aria-label={`Отклонить заявку ${row.firstName} ${row.lastName}`}
                        onClick={() => void setStatus(row, "rejected")}
                      >
                        <UserX className="size-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === row.registrationId}
                        className="grid size-7 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
                        title="Вернуть заявку"
                        aria-label={`Вернуть заявку ${row.firstName} ${row.lastName}`}
                        onClick={() => void setStatus(row, "pending")}
                      >
                        <X className="size-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === row.registrationId}
                      className="grid size-7 place-items-center border border-line text-negative transition-colors hover:border-negative disabled:opacity-40"
                      title="Удалить из турнира"
                      aria-label={`Удалить из турнира ${row.firstName} ${row.lastName}`}
                      onClick={() => void hardRemove(row)}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                    <OwnerElementSwitch
                      kind="registration"
                      itemKey={row.registrationId}
                      label={`${row.lastName} ${row.firstName}`}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-divider md:hidden">
        {filtered.map((row, index) => (
          <li key={row.playerId} className="py-4">
            <div className="flex items-start gap-3">
              <span className="w-6 shrink-0 pt-1 text-[0.66rem] tabular-nums text-ink-faint">
                {row.seed ?? index + 1}
              </span>
              <Avatar firstName={row.firstName} lastName={row.lastName} size="sm" />
              <div className="min-w-0 flex-1">
                <Link href={`/players/${row.slug}`} className="text-[0.95rem] font-medium text-ink">
                  {row.firstName} {row.lastName}
                </Link>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <CategoryBadge category={row.category} withName={false} />
                  <span className="text-[0.72rem] tabular-nums text-ink-soft">{formatRating(row.rating)}</span>
                  <span className={cn("badge", TONE[row.status])}>
                    {REGISTRATION_STATUS_LABEL[row.status]}
                  </span>
                </div>
                <p className="mt-1.5 text-[0.62rem] uppercase tracking-[0.1em] text-ink-faint">
                  Подана{" "}
                  {new Date(row.registeredAt).toLocaleDateString("ru-RU", {
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </p>
              </div>
            </div>

            {isPairs ? (
              <div className="mt-3 border-t border-divider pt-3 text-[0.78rem] text-ink-soft">
                <p className="text-[0.58rem] uppercase tracking-[0.12em] text-ink-faint">Партнёр</p>
                <div className="mt-1.5">
                  {editingPairId === row.registrationId ? (
                    <div className="space-y-2 py-1">
                      <label className="flex min-h-11 items-center gap-2 text-[0.78rem]">
                        <input
                          type="checkbox"
                          checked={editLooking}
                          onChange={(event) => {
                            setEditLooking(event.target.checked);
                            if (event.target.checked) setEditPartnerId("");
                          }}
                          className="size-4 accent-[var(--color-ink)]"
                        />
                        Ищу партнёра
                      </label>
                      {!editLooking ? (
                        <PlayerPicker
                          players={partnerCandidatesFor(row.playerId, row.partnerId)}
                          value={editPartnerId}
                          onChange={setEditPartnerId}
                          disabled={playersLoading || busyId === row.registrationId}
                          placeholder="Выберите партнёра"
                          searchPlaceholder="Фамилия, имя, город, категория…"
                          emptyText="Партнёры не найдены"
                          ariaLabel={`Партнёр для ${row.firstName} ${row.lastName}`}
                          triggerClassName="min-h-[44px] text-sm"
                          clearLabel={editPartnerId ? "Сбросить выбор" : undefined}
                        />
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={busyId === row.registrationId}
                          onClick={() => void savePair(row)}
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          disabled={busyId === row.registrationId}
                          onClick={() => setEditingPairId(null)}
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : row.partnerId && (row.partnerFirstName || row.partnerName) ? (
                    <PlayerMini
                      player={{
                        id: row.partnerId,
                        firstName: row.partnerFirstName || row.partnerName || "",
                        lastName: row.partnerLastName || "",
                        slug: row.partnerSlug,
                        category: row.partnerCategory,
                        rating: row.partnerRating,
                      }}
                    />
                  ) : row.lookingForPartner ? (
                    <span className="text-warning">ищу партнёра</span>
                  ) : (
                    "—"
                  )}
                </div>
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-divider pt-3">
              {isPairs &&
              row.status !== "cancelled" &&
              row.status !== "rejected" &&
              editingPairId !== row.registrationId ? (
                <button
                  type="button"
                  disabled={busyId === row.registrationId}
                  className="grid size-11 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
                  title="Собрать / изменить пару"
                  aria-label={`Изменить пару ${row.firstName} ${row.lastName}`}
                  onClick={() => openPairEditor(row)}
                >
                  <Users className="size-4" />
                </button>
              ) : null}
              {row.status !== "confirmed" && (
                <button
                  type="button"
                  disabled={busyId === row.registrationId}
                  className="grid size-11 place-items-center border border-line text-positive transition-colors hover:border-positive disabled:opacity-40"
                  title="Подтвердить"
                  aria-label={`Подтвердить ${row.firstName} ${row.lastName}`}
                  onClick={() => void setStatus(row, "confirmed")}
                >
                  <UserCheck className="size-4" />
                </button>
              )}
              {row.status === "confirmed" && (
                <button
                  type="button"
                  disabled={busyId === row.registrationId}
                  className="grid size-11 place-items-center border border-line text-ink-muted transition-colors hover:border-line-strong hover:text-ink disabled:opacity-40"
                  title="Перевести в лист ожидания"
                  aria-label={`Перевести ${row.firstName} ${row.lastName} в лист ожидания`}
                  onClick={() => void setStatus(row, "waitlist")}
                >
                  <Clock className="size-4" />
                </button>
              )}
              {row.status !== "rejected" && row.status !== "cancelled" ? (
                <button
                  type="button"
                  disabled={busyId === row.registrationId}
                  className="grid size-11 place-items-center border border-line text-negative transition-colors hover:border-negative disabled:opacity-40"
                  title="Отклонить заявку"
                  aria-label={`Отклонить заявку ${row.firstName} ${row.lastName}`}
                  onClick={() => void setStatus(row, "rejected")}
                >
                  <UserX className="size-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyId === row.registrationId}
                  className="grid size-11 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink disabled:opacity-40"
                  title="Вернуть заявку"
                  aria-label={`Вернуть заявку ${row.firstName} ${row.lastName}`}
                  onClick={() => void setStatus(row, "pending")}
                >
                  <X className="size-4" />
                </button>
              )}
              <button
                type="button"
                disabled={busyId === row.registrationId}
                className="grid size-11 place-items-center border border-line text-negative transition-colors hover:border-negative disabled:opacity-40"
                title="Удалить из турнира"
                aria-label={`Удалить из турнира ${row.firstName} ${row.lastName}`}
                onClick={() => void hardRemove(row)}
              >
                <Trash2 className="size-4" />
              </button>
              <OwnerElementSwitch
                kind="registration"
                itemKey={row.registrationId}
                label={`${row.lastName} ${row.firstName}`}
              />
            </div>
          </li>
        ))}
      </ul>

      {filtered.length === 0 && (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium">Игроки не найдены</p>
          <p className="mt-1 text-xs text-ink-muted">Сбросьте поиск или выберите другой статус.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3">
        <p className="text-[0.64rem] text-ink-faint">
          Турнир «{tournamentTitle}» · {rows.length} заявок
        </p>
        <Link href={`/tournaments/${tournamentSlug}`} className="link-arrow text-[0.7rem]">
          Карточка турнира
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {(notice || error) && (
        <div className="pb-2 pt-2">
          <DemoNote>
            <span className="inline-flex items-start gap-1.5">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{error ?? notice}</span>
            </span>
          </DemoNote>
        </div>
      )}
    </div>
  );
}
