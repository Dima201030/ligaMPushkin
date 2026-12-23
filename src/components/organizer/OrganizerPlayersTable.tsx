"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { CategorySlug, Player, ProfileVerificationStatus } from "@/lib/types";
import { CATEGORIES } from "@/lib/domain";
import { cn, formatDateShort, formatRating, winRate } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { CategoryText } from "@/components/ui/Badges";
import { Modal } from "@/components/motion/Modal";
import { confirmPlayerVerification, updateOrganizerPlayer } from "@/lib/api/organizer-ratings";
import { deleteOrganizerPlayer } from "@/lib/api/organizer-players";
import { validateBirthAge } from "@/lib/club-limits";
import { searchPlayers, normalizePlayerSearch } from "@/lib/player-search";
import { AddPlaceholderPlayerForm } from "./AddPlaceholderPlayerForm";
import { PlayerCapabilitiesPanel } from "./PlayerCapabilitiesPanel";
import { DemoNote } from "./OrganizerUI";

type Tab = "all" | "pending" | "approved" | "rejected" | "placeholders";
type Sort = "rating" | "name" | "points" | "matches" | "recent";

const PAGE_SIZE = 25;

const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Все" },
  { value: "pending", label: "Ждут проверки" },
  { value: "approved", label: "Подтверждены" },
  { value: "rejected", label: "Отклонены" },
  { value: "placeholders", label: "Без аккаунта" },
];

function verificationLabel(status?: ProfileVerificationStatus) {
  switch (status) {
    case "approved":
      return "Подтверждён";
    case "rejected":
      return "Отклонён";
    default:
      return "Ждёт проверки";
  }
}

function statusTone(status?: ProfileVerificationStatus) {
  if (status === "approved") return "text-positive";
  if (status === "rejected") return "text-negative";
  return "text-warning";
}

function matchesTab(player: Player, tab: Tab) {
  const status = player.verificationStatus ?? "pending";
  if (tab === "all") return true;
  if (tab === "placeholders") return Boolean(player.isPlaceholder);
  if (player.isPlaceholder) return false;
  if (tab === "pending") return status === "pending";
  if (tab === "approved") return status === "approved";
  return status === "rejected";
}

export function OrganizerPlayersTable({
  players,
  canEditCapabilities = false,
  canWipe = false,
}: {
  players: Player[];
  canEditCapabilities?: boolean;
  canWipe?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [category, setCategory] = useState<string>("all");
  const [sort, setSort] = useState<Sort>("rating");
  const [page, setPage] = useState(1);
  const [patches, setPatches] = useState<Record<string, Partial<Player>>>({});
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [openPlayerId, setOpenPlayerId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement | null>(null);

  const effectivePlayers = useMemo(
    () =>
      players
        .filter((player) => !removedIds.includes(player.id))
        .map((player) => ({ ...player, ...patches[player.id] })),
    [players, patches, removedIds],
  );

  useEffect(() => {
    setPage(1);
  }, [query, tab, category, sort]);

  const tabCounts = useMemo(() => {
    const counts: Record<Tab, number> = {
      all: effectivePlayers.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      placeholders: 0,
    };
    for (const player of effectivePlayers) {
      if (player.isPlaceholder) {
        counts.placeholders += 1;
        continue;
      }
      const status = player.verificationStatus ?? "pending";
      counts[status] += 1;
    }
    return counts;
  }, [effectivePlayers]);

  const rows = useMemo(() => {
    const filteredByFacets = effectivePlayers.filter(
      (player) =>
        matchesTab(player, tab) &&
        (category === "all" || player.category === category),
    );

    if (normalizePlayerSearch(query)) {
      // Relevance order is more useful than a column sort while searching.
      return searchPlayers(
        filteredByFacets.map((player) => ({
          ...player,
          level: player.category,
          hint: player.isPlaceholder ? "заготовка" : undefined,
        })),
        query,
      );
    }

    return [...filteredByFacets].sort((a, b) => {
      if (sort === "name") {
        return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, "ru");
      }
      if (sort === "points") return b.points - a.points;
      if (sort === "matches") return b.wins + b.losses - (a.wins + a.losses);
      if (sort === "recent") {
        return new Date(b.memberSince || 0).getTime() - new Date(a.memberSince || 0).getTime();
      }
      return b.rating - a.rating;
    });
  }, [effectivePlayers, tab, category, query, sort]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageRows = rows.slice(pageStart, pageStart + PAGE_SIZE);

  const openPlayer = openPlayerId
    ? effectivePlayers.find((player) => player.id === openPlayerId) ?? null
    : null;

  function showFeedback(message: string, kind: "notice" | "error") {
    if (kind === "error") {
      setNotice(null);
      setError(message);
    } else {
      setError(null);
      setNotice(message);
    }
    requestAnimationFrame(() => {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function handleSaved(id: string, patch: Partial<Player>, message: string) {
    setPatches((current) => ({
      ...current,
      [id]: { ...current[id], ...patch },
    }));
    showFeedback(message, "notice");
    router.refresh();
  }

  function handleDeleted(id: string, message: string) {
    setRemovedIds((current) => [...current, id]);
    setOpenPlayerId(null);
    showFeedback(message, "notice");
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div ref={feedbackRef} className="space-y-2">
        {error && <DemoNote className="text-negative">{error}</DemoNote>}
        {notice && (
          <DemoNote>
            <span className="inline-flex items-start gap-1.5">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{notice}</span>
            </span>
          </DemoNote>
        )}
      </div>

      <div className="no-scrollbar flex flex-wrap items-baseline gap-x-5 gap-y-2 border-b border-line pb-3">
        {TABS.map((item) => {
          const count = tabCounts[item.value];
          if (item.value === "rejected" && count === 0 && tab !== "rejected") return null;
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
              aria-pressed={tab === item.value}
            >
              {item.label}
              <span className="text-[0.55rem] tabular-nums text-ink-faint">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Поиск игрока</span>
          <Search
            className="pointer-events-none absolute left-0 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint"
            aria-hidden="true"
          />
          <input
            className="field min-h-[36px] border-0 border-b border-line bg-transparent pl-6 text-xs focus:border-ink"
            placeholder="Фамилия, имя, город, email, категория"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          className="field min-h-[36px] w-auto max-w-full border-0 border-b border-line bg-transparent text-xs focus:border-ink"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          aria-label="Категория"
        >
          <option value="all">Все категории</option>
          {CATEGORIES.map((item) => (
            <option key={item.slug} value={item.slug} style={{ color: item.textColor ?? item.color }}>
              {item.name}
            </option>
          ))}
        </select>
        <select
          className="field min-h-[36px] w-auto max-w-full border-0 border-b border-line bg-transparent text-xs focus:border-ink"
          value={sort}
          onChange={(event) => setSort(event.target.value as Sort)}
          aria-label="Сортировка"
          disabled={Boolean(normalizePlayerSearch(query))}
        >
          <option value="rating">По рейтингу</option>
          <option value="points">По очкам</option>
          <option value="matches">По числу матчей</option>
          <option value="name">По фамилии</option>
          <option value="recent">Новые в базе</option>
        </select>
        <div className="w-full sm:ml-auto sm:w-auto">
          <AddPlaceholderPlayerForm />
        </div>
      </div>

      <p className="text-[0.62rem] uppercase tracking-[0.14em] text-ink-muted">
        {rows.length} из {effectivePlayers.length} игроков
        {normalizePlayerSearch(query) ? " · сортировка по совпадению" : ""}
        {tabCounts.placeholders > 0 ? " · заготовки объединяйте во вкладке «Заявки»" : ""}
      </p>

      <div className="border-y border-line">
        <div className="hidden overflow-x-auto md:block">
          <table className="data-table min-w-[720px]">
            <thead>
              <tr>
                <th>Игрок</th>
                <th>Категория</th>
                <th>Статус</th>
                <th className="text-right">Рейтинг</th>
                <th className="text-right">Матчи</th>
                <th className="text-right">% побед</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {pageRows.map((player) => {
                const rate = winRate(player.wins, player.losses);
                const status = player.verificationStatus ?? "pending";
                const label = player.isPlaceholder ? "Без аккаунта" : verificationLabel(status);
                return (
                  <tr key={player.id}>
                    <td className="min-w-[220px]">
                      <button
                        type="button"
                        className="group flex items-center gap-2.5 text-left"
                        onClick={() => setOpenPlayerId(player.id)}
                      >
                        <Avatar
                          firstName={player.firstName}
                          lastName={player.lastName}
                          src={player.avatarUrl}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[0.78rem] font-medium text-ink transition-opacity group-hover:opacity-60">
                            {player.lastName} {player.firstName}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.6rem] text-ink-faint">
                            {player.isPlaceholder ? (
                              <span className="uppercase tracking-[0.08em] text-warning">заготовка</span>
                            ) : (
                              <>
                                {player.city ? <span>{player.city}</span> : null}
                                {player.email ? <span className="truncate">{player.email}</span> : null}
                                {!player.city && !player.email ? <span>—</span> : null}
                              </>
                            )}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td>
                      <CategoryText category={player.category} className="text-[0.66rem]" />
                    </td>
                    <td>
                      <span
                        className={cn(
                          "whitespace-nowrap text-[0.6rem] uppercase tracking-[0.1em]",
                          player.isPlaceholder ? "text-warning" : statusTone(status),
                        )}
                      >
                        {label}
                      </span>
                    </td>
                    <td className="text-right text-[0.78rem] tabular-nums text-ink">{formatRating(player.rating)}</td>
                    <td className="text-right text-[0.7rem] tabular-nums text-ink-soft">
                      {player.wins}–{player.losses}
                    </td>
                    <td className="text-right">
                      <span
                        className={cn(
                          "text-[0.7rem] tabular-nums",
                          rate >= 60 ? "text-positive" : "text-ink-soft",
                        )}
                      >
                        {rate}%
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="grid size-7 place-items-center border border-line text-ink-muted transition-colors hover:border-ink hover:text-ink"
                        title="Открыть карточку"
                        aria-label={`Открыть карточку ${player.lastName} ${player.firstName}`}
                        onClick={() => setOpenPlayerId(player.id)}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <ul className="divide-y divide-divider md:hidden">
          {pageRows.map((player) => {
            const rate = winRate(player.wins, player.losses);
            const status = player.verificationStatus ?? "pending";
            const label = player.isPlaceholder ? "Без аккаунта" : verificationLabel(status);
            return (
              <li key={player.id} className="py-3.5">
                <button
                  type="button"
                  className="flex w-full items-start gap-3 text-left"
                  onClick={() => setOpenPlayerId(player.id)}
                >
                  <Avatar
                    firstName={player.firstName}
                    lastName={player.lastName}
                    src={player.avatarUrl}
                    size="sm"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.95rem] font-medium text-ink">
                      {player.lastName} {player.firstName}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.66rem]">
                      <CategoryText category={player.category} className="text-[0.66rem]" />
                      <span
                        className={cn(
                          "uppercase tracking-[0.1em]",
                          player.isPlaceholder ? "text-warning" : statusTone(status),
                        )}
                      >
                        {label}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-[0.6rem] text-ink-faint">
                      {player.isPlaceholder
                        ? "заготовка"
                        : [player.city, player.email].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-[0.95rem] tabular-nums text-ink">{formatRating(player.rating)}</span>
                    <span
                      className={cn(
                        "mt-1 block text-[0.7rem] tabular-nums",
                        rate >= 60 ? "text-positive" : "text-ink-soft",
                      )}
                    >
                      {player.wins}–{player.losses} · {rate}%
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {rows.length === 0 && (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium">Игроки не найдены</p>
            <p className="mt-1 text-xs text-ink-muted">
              Измените запрос, категорию или вкладку статуса.
            </p>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
            Показано {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, rows.length)} из {rows.length}
          </p>
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Назад
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => setPage(number)}
                  aria-current={number === currentPage ? "page" : undefined}
                  className={cn(
                    "min-w-7 border px-2 py-1 text-[0.64rem] tabular-nums transition-colors",
                    number === currentPage
                      ? "border-ink bg-ink text-ink-inverse"
                      : "border-line text-ink-muted hover:border-ink hover:text-ink",
                  )}
                >
                  {number}
                </button>
              ))}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={currentPage >= totalPages}
                onClick={() => setPage(currentPage + 1)}
              >
                Вперёд
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {CATEGORIES.map((item) => {
          const count = effectivePlayers.filter((player) => player.category === item.slug).length;
          if (!count) return null;
          return (
            <span key={item.slug} className="inline-flex items-baseline gap-1.5">
              <CategoryText
                category={item.slug}
                dot
                className="text-[0.62rem] uppercase tracking-[0.12em]"
              />
              <span className="text-[0.62rem] tabular-nums text-ink">{count}</span>
            </span>
          );
        })}
      </div>

      {openPlayer ? (
        <PlayerDetailsModal
          key={openPlayer.id}
          player={openPlayer}
          canEditCapabilities={canEditCapabilities}
          canWipe={canWipe}
          onClose={() => setOpenPlayerId(null)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  );
}

function PlayerDetailsModal({
  player,
  canEditCapabilities,
  canWipe,
  onClose,
  onSaved,
  onDeleted,
}: {
  player: Player;
  canEditCapabilities: boolean;
  canWipe: boolean;
  onClose: () => void;
  onSaved: (id: string, patch: Partial<Player>, message: string) => void;
  onDeleted: (id: string, message: string) => void;
}) {
  const [firstName, setFirstName] = useState(player.firstName);
  const [lastName, setLastName] = useState(player.lastName);
  const [category, setCategory] = useState<CategorySlug>(player.category);
  const [birthDate, setBirthDate] = useState(player.birthDate ?? "");
  const [busy, setBusy] = useState<"save" | "approve" | "reject" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const status: ProfileVerificationStatus = player.verificationStatus ?? "pending";
  const trimmedFirst = firstName.trim();
  const trimmedLast = lastName.trim();
  const nameChanged =
    trimmedFirst !== player.firstName.trim() || trimmedLast !== player.lastName.trim();
  const levelChanged = category !== player.category;
  const birthChanged = birthDate !== (player.birthDate ?? "");
  const dirty = nameChanged || levelChanged || birthChanged;
  const fullName = `${trimmedLast} ${trimmedFirst}`.trim() || `${player.lastName} ${player.firstName}`;

  function clearMessages() {
    setError(null);
    setSaved(null);
  }

  async function save() {
    clearMessages();
    if (!trimmedFirst || !trimmedLast) {
      setError("Имя и фамилия не могут быть пустыми.");
      return;
    }
    if (birthChanged) {
      if (!birthDate.trim()) {
        setError("Дата рождения не может быть пустой — укажите корректную дату.");
        return;
      }
      const ageError = validateBirthAge(birthDate);
      if (ageError) {
        setError(ageError);
        return;
      }
    }
    if (!dirty || busy) return;

    setBusy("save");
    try {
      const result = await updateOrganizerPlayer(player.id, {
        ...(nameChanged ? { firstName: trimmedFirst, lastName: trimmedLast } : {}),
        ...(levelChanged ? { level: category } : {}),
        ...(birthChanged ? { birthDate } : {}),
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const patch: Partial<Player> = {};
      if (nameChanged) {
        patch.firstName = trimmedFirst;
        patch.lastName = trimmedLast;
      }
      if (levelChanged) patch.category = category;
      if (birthChanged) patch.birthDate = birthDate;
      const message = `${fullName}: данные сохранены.`;
      onSaved(player.id, patch, message);
      setSaved(message);
    } catch {
      setError("Не удалось сохранить изменения. Проверьте соединение и сессию организатора.");
    } finally {
      setBusy(null);
    }
  }

  async function verify(nextStatus: "approved" | "rejected") {
    clearMessages();
    if (!trimmedFirst || !trimmedLast) {
      setError("Имя и фамилия не могут быть пустыми.");
      return;
    }
    const dateForVerify = birthDate.trim();
    if (nextStatus === "approved") {
      if (!dateForVerify) {
        setError("Укажите дату рождения, затем подтвердите профиль ещё раз.");
        return;
      }
      const ageError = validateBirthAge(dateForVerify);
      if (ageError) {
        setError(ageError);
        return;
      }
    } else if (dateForVerify) {
      const ageError = validateBirthAge(dateForVerify);
      if (ageError) {
        setError(ageError);
        return;
      }
    }
    if (busy) return;

    setBusy(nextStatus === "approved" ? "approve" : "reject");
    try {
      const result = await confirmPlayerVerification(player.id, {
        firstName: trimmedFirst,
        lastName: trimmedLast,
        birthDate: dateForVerify,
        level: category,
        phone: player.phone,
        status: nextStatus,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const patch: Partial<Player> = {
        firstName: trimmedFirst,
        lastName: trimmedLast,
        category,
        verificationStatus: nextStatus,
      };
      if (dateForVerify) patch.birthDate = dateForVerify;
      const message =
        nextStatus === "approved"
          ? `${fullName}: профиль подтверждён, игрок может записываться на турниры.`
          : `${fullName}: подтверждение профиля отклонено.`;
      onSaved(player.id, patch, message);
      setSaved(message);
    } catch {
      setError("Не удалось подтвердить профиль. Проверьте соединение и что вы вошли как организатор.");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    clearMessages();
    if (busy) return;
    if (
      !window.confirm(
        `Удалить ${fullName}?\n\nАккаунт будет обезличен («Удалённый аккаунт») и исчезнет из участников, рейтинга, игроков и активных заявок.`,
      )
    ) {
      return;
    }
    setBusy("delete");
    const result = await deleteOrganizerPlayer(player.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onDeleted(player.id, `${fullName} удалён и обезличен во всех списках.`);
  }

  return (
    <Modal
      open
      title="Карточка игрока"
      onClose={busy ? () => undefined : onClose}
      cancelLabel=""
      className="modal-panel-wide"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-start gap-3">
          <Avatar firstName={trimmedFirst || player.firstName} lastName={trimmedLast || player.lastName} src={player.avatarUrl} size="md" />
          <div className="min-w-0 flex-1">
            <p className="text-[0.86rem] font-medium text-ink">{fullName}</p>
            <p className="mt-0.5 break-words text-[0.68rem] text-ink-muted">
              {player.isPlaceholder ? "Без email · заготовка" : player.email || "Email не указан"}
              {player.phone ? ` · ${player.phone}` : ""}
            </p>
            <p className="mt-0.5 text-[0.64rem] text-ink-faint">
              {player.city || "Город не указан"}
              {player.memberSince ? ` · на платформе с ${formatDateShort(player.memberSince)}` : ""}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 text-[0.6rem] uppercase tracking-[0.1em]",
              player.isPlaceholder ? "text-warning" : statusTone(status),
            )}
          >
            {player.isPlaceholder ? "Без аккаунта" : verificationLabel(status)}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Фамилия</span>
            <input
              className="field text-sm"
              value={lastName}
              onChange={(event) => {
                setLastName(event.target.value);
                clearMessages();
              }}
              autoComplete="off"
              disabled={busy !== null}
            />
          </label>
          <label className="block">
            <span className="field-label">Имя</span>
            <input
              className="field text-sm"
              value={firstName}
              onChange={(event) => {
                setFirstName(event.target.value);
                clearMessages();
              }}
              autoComplete="off"
              disabled={busy !== null}
            />
          </label>
          <label className="block">
            <span className="field-label">Категория</span>
            <select
              className="field text-sm"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as CategorySlug);
                clearMessages();
              }}
              disabled={busy !== null}
            >
              {CATEGORIES.map((item) => (
                <option key={item.slug} value={item.slug} style={{ color: item.textColor ?? item.color }}>
                  {item.name} — {item.note}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Дата рождения</span>
            <input
              type="date"
              className="field text-sm"
              value={birthDate}
              onChange={(event) => {
                setBirthDate(event.target.value);
                clearMessages();
              }}
              disabled={busy !== null}
            />
          </label>
        </div>

        <div className="grid gap-2 border-t border-line pt-4 text-[0.68rem] text-ink-muted sm:grid-cols-3">
          <p>
            Рейтинг: <span className="tabular-nums text-ink">{formatRating(player.rating)}</span>
            <span className="text-ink-faint"> · {player.points} очков</span>
          </p>
          <p>
            Матчи:{" "}
            <span className="tabular-nums text-ink">
              {player.wins}–{player.losses}
            </span>
            <span className="text-ink-faint"> · {winRate(player.wins, player.losses)}% побед</span>
          </p>
          <p className="sm:text-right">
            <Link
              href={`/players/${player.slug}`}
              className="inline-flex items-center gap-1 text-[0.62rem] uppercase tracking-[0.1em] text-ink-muted transition-colors hover:text-ink"
            >
              Профиль на сайте
              <ExternalLink className="size-3" aria-hidden="true" />
            </Link>
          </p>
        </div>

        {player.isPlaceholder ? (
          <p className="border-y border-line py-3 text-[0.68rem] leading-relaxed text-ink-muted">
            Профиль-заготовка уже допущен к турнирам. Когда игрок зарегистрируется, объедините его
            с заявкой во вкладке{" "}
            <Link href="/organizer/applications" className="text-ink underline underline-offset-2">
              «Заявки»
            </Link>
            . Дату рождения можно указать здесь.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
              Проверка профиля
            </span>
            <div className="flex flex-wrap gap-1.5 sm:ml-auto">
              {status !== "approved" && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy !== null}
                  onClick={() => void verify("approved")}
                >
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {busy === "approve" ? "Подтверждаем…" : "Подтвердить"}
                </button>
              )}
              {status !== "rejected" && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm text-negative"
                  disabled={busy !== null}
                  onClick={() => void verify("rejected")}
                >
                  {busy === "reject" ? "Сохраняем…" : "Отклонить"}
                </button>
              )}
            </div>
          </div>
        )}

        {canEditCapabilities && !player.isPlaceholder ? (
          <PlayerCapabilitiesPanel playerId={player.id} />
        ) : null}

        {error && (
          <p
            role="alert"
            className="border border-negative/30 bg-negative/5 px-3 py-2 text-[0.74rem] leading-relaxed text-negative"
          >
            {error}
          </p>
        )}
        {saved && (
          <p
            role="status"
            className="flex items-start gap-2 border border-positive/30 px-3 py-2 text-[0.74rem] leading-relaxed text-positive"
          >
            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>{saved}</span>
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          {canWipe ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm text-negative hover:border-negative"
              disabled={busy !== null}
              onClick={() => void remove()}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              {busy === "delete" ? "Удаляем…" : "Удалить аккаунт"}
            </button>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onClose}
              disabled={busy !== null}
            >
              Закрыть
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => void save()}
              disabled={!dirty || busy !== null}
            >
              {busy === "save" ? "Сохраняем…" : "Сохранить изменения"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
