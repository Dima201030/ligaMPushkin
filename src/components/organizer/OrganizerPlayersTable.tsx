"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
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
import { LIVE_PLAYERS } from "@/lib/live-ui";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";
import { searchPlayers, normalizePlayerSearch } from "@/lib/player-search";
import { AddPlaceholderPlayerForm } from "./AddPlaceholderPlayerForm";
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
  canWipe = false,
}: {
  players: Player[];
  canWipe?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [added, setAdded] = useState<Player[]>([]);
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

  const effectivePlayers = useMemo(() => {
    const merged = [...added, ...players.filter((player) => !added.some((item) => item.id === player.id))];
    return merged
      .filter((player) => !removedIds.includes(player.id))
      .map((player) => ({ ...player, ...patches[player.id] }));
  }, [players, patches, removedIds, added]);

  useEffect(() => {
    const onAdded = (event: Event) => {
      const player = (event as CustomEvent<Player>).detail;
      if (!player?.id) return;
      setAdded((current) => [player, ...current.filter((item) => item.id !== player.id)]);
    };
    window.addEventListener(LIVE_PLAYERS, onAdded);
    return () => window.removeEventListener(LIVE_PLAYERS, onAdded);
  }, []);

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
  }

  function handleDeleted(id: string, message: string) {
    setRemovedIds((current) => [...current, id]);
    setOpenPlayerId(null);
    showFeedback(message, "notice");
  }

  function exportCsv() {
    const header = ["Фамилия", "Имя", "Город", "Категория", "Рейтинг", "Очки", "Победы", "Поражения", "Статус"];
    const body = rows.map((player) => [
      player.lastName,
      player.firstName,
      player.city ?? "",
      player.category,
      String(player.rating),
      String(player.points),
      String(player.wins),
      String(player.losses),
      player.isPlaceholder ? "заготовка" : verificationLabel(player.verificationStatus),
    ]);
    const csv =
      "\uFEFF" +
      [header, ...body].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "otla-players.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="pnl pnl--cut" aria-label="Реестр игроков">
      <div className="pnl-head">
        <div>
          <div className="pnl-eyebrow">Реестр игроков</div>
          <h2 className="pnl-title">База платформы</h2>
          <p className="pnl-sub">Откройте человека, чтобы изменить имя, категорию или статус проверки</p>
        </div>
        <div className="ahead-actions">
          <button className="abtn abtn--sm" type="button" onClick={exportCsv}>
            Экспорт CSV
          </button>
          <AddPlaceholderPlayerForm />
        </div>
      </div>

      <div ref={feedbackRef} style={{ padding: "0 22px" }}>
        {error ? <DemoNote>{error}</DemoNote> : null}
        {notice ? <DemoNote>{notice}</DemoNote> : null}
      </div>

      <div className="pnl-body" style={{ paddingBottom: 0 }}>
        <div className="pfilter">
          <div className="pfilter-cats" role="tablist" aria-label="Фильтр игроков">
            {TABS.map((item) => {
              const count = tabCounts[item.value];
              if (item.value === "rejected" && count === 0 && tab !== "rejected") return null;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.value}
                  className={tab === item.value ? "is-active" : ""}
                  onClick={() => setTab(item.value)}
                >
                  {item.label} <b>{count}</b>
                </button>
              );
            })}
            {CATEGORIES.map((item) => {
              const count = effectivePlayers.filter((player) => player.category === item.slug).length;
              return (
                <button
                  key={item.slug}
                  type="button"
                  className={category === item.slug ? "is-active" : ""}
                  onClick={() => setCategory(category === item.slug ? "all" : item.slug)}
                >
                  {item.name} <b>{count}</b>
                </button>
              );
            })}
          </div>
          <label className="psearch">
            <span className="sr-only">Поиск по игрокам</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              placeholder="Фамилия, имя, город, email"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
            />
          </label>
        </div>
        <div className="a-select" style={{ margin: "12px 0" }}>
          <select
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
        </div>
      </div>

      <div className="scroll-hint">Листайте таблицу вбок →</div>
      <div className="pscroll">
        <div className="ptable">
          <div className="pth">
            <span>#</span>
            <span>Игрок</span>
            <span>Город</span>
            <span>Категория</span>
            <span>Очки</span>
            <span>Elo</span>
            <span>Матчи</span>
            <span />
          </div>
          {pageRows.length === 0 ? (
            <div className="pempty">
              <b>Игроки не найдены</b>
              <span>Измените запрос, категорию или вкладку статуса.</span>
            </div>
          ) : (
            pageRows.map((player, index) => {
              const status = player.verificationStatus ?? "pending";
              const label = player.isPlaceholder ? "Без аккаунта" : verificationLabel(status);
              const initials = `${(player.lastName[0] ?? "").toUpperCase()}${(player.firstName[0] ?? "").toUpperCase()}`;
              return (
                <Switchable kind="player" itemKey={player.id} key={player.id}>
                <div className="owner-row">
                <button
                  type="button"
                  className="ptr"
                  onClick={() => setOpenPlayerId(player.id)}
                >
                  <span className="pt-pos">{String(pageStart + index + 1).padStart(2, "0")}</span>
                  <span className="pt-player">
                    <span className="adm-ava adm-ava--sm">{initials || "—"}</span>
                    <span>
                      <b>
                        {player.lastName} {player.firstName}
                      </b>
                      <small>
                        {label}
                        {player.email ? ` · ${player.email}` : ""}
                      </small>
                    </span>
                  </span>
                  <span className="pt-club">{player.city || "—"}</span>
                  <span className="cat" data-cat={player.category}>
                    {player.category}
                  </span>
                  <span className="num primary">{player.points}</span>
                  <span className="num">{formatRating(player.rating)}</span>
                  <span className="num">
                    {player.wins}–{player.losses}
                  </span>
                  <span className="pt-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
                <OwnerElementSwitch
                  kind="player"
                  itemKey={player.id}
                  label={`${player.lastName} ${player.firstName}`}
                />
                </div>
                </Switchable>
              );
            })
          )}
        </div>
      </div>

      <div className="pmeta-row">
        <span>
          Показано {rows.length ? pageStart + 1 : 0}–{Math.min(pageStart + PAGE_SIZE, rows.length)} из {rows.length}
          {normalizePlayerSearch(query) ? " · сортировка по совпадению" : ""}
        </span>
        {totalPages > 1 ? (
          <span className="ahead-actions">
            <button type="button" className="abtn abtn--sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
              Назад
            </button>
            <button type="button" className="abtn abtn--sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
              Вперёд
            </button>
          </span>
        ) : null}
      </div>

      {openPlayer ? (
        <div className="adm-legacy">
          <PlayerDetailsModal
            key={openPlayer.id}
            player={openPlayer}
            canWipe={canWipe}
            onClose={() => setOpenPlayerId(null)}
            onSaved={handleSaved}
            onDeleted={handleDeleted}
          />
        </div>
      ) : null}
    </section>
  );
}

function PlayerDetailsModal({
  player,
  canWipe,
  onClose,
  onSaved,
  onDeleted,
}: {
  player: Player;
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
