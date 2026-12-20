"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { CATEGORY_BY_SLUG } from "@/lib/domain";
import { searchPlayers, type SearchablePlayer } from "@/lib/player-search";
import type { CategorySlug } from "@/lib/types";
import { cn, formatRating } from "@/lib/utils";
import { CategoryText } from "@/components/ui/Badges";

export interface PlayerPickerOption extends SearchablePlayer {
  rating?: number;
  /** Small contextual note, e.g. «похожее ФИО». */
  hint?: string;
}

type PanelPosition = {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
};

export function PlayerPicker({
  players,
  value,
  onChange,
  label,
  placeholder = "Выберите игрока",
  searchPlaceholder = "Фамилия, имя, город, категория…",
  emptyText = "Игроки не найдены",
  clearLabel,
  disabled = false,
  invalid = false,
  className,
  triggerClassName,
  ariaLabel,
  autoFocus = false,
}: {
  players: PlayerPickerOption[];
  value: string;
  onChange: (playerId: string) => void;
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** Optional clear action («Не объединять» / «Сбросить выбор»). */
  clearLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  triggerClassName?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [position, setPosition] = useState<PanelPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const optionIdPrefix = useId();
  const selected = useMemo(
    () => players.find((player) => player.id === value) ?? null,
    [players, value],
  );

  const filtered = useMemo(() => searchPlayers(players, query), [players, query]);
  const trimmedQuery = query.trim();

  const close = useCallback((restoreFocus = false) => {
    setOpen(false);
    setQuery("");
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const updatePosition = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 8;
    const width = Math.min(
      Math.max(rect.width, Math.min(320, window.innerWidth - margin * 2)),
      window.innerWidth - margin * 2,
    );
    const left = Math.min(
      Math.max(margin, rect.left),
      Math.max(margin, window.innerWidth - width - margin),
    );
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(170, Math.min(340, openUp ? spaceAbove - 4 : spaceBelow - 4));
    setPosition(
      openUp
        ? {
            left,
            width,
            maxHeight,
            bottom: Math.max(margin, window.innerHeight - rect.top + 4),
          }
        : {
            left,
            width,
            maxHeight,
            top: Math.min(rect.bottom + 4, window.innerHeight - margin - maxHeight),
          },
    );
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      updatePosition();
    });
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      close();
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    const onViewportChange = () => updatePosition();
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, close, updatePosition]);

  function openPicker() {
    if (disabled) return;
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  }

  function choose(playerId: string) {
    onChange(playerId);
    close(true);
  }

  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filtered.length === 0) return;
      setActiveIndex((index) => (index + 1) % filtered.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filtered.length === 0) return;
      setActiveIndex((index) => (index - 1 + filtered.length) % filtered.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const pick = filtered[activeIndex] ?? filtered[0];
      if (pick) choose(pick.id);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") {
      event.preventDefault();
      close(true);
    }
  }

  const panelStyle: CSSProperties | undefined = position
    ? {
        position: "fixed",
        left: position.left,
        width: position.width,
        top: position.top,
        bottom: position.bottom,
        maxHeight: position.maxHeight,
        zIndex: 120,
        boxShadow: "var(--shadow-modal)",
      }
    : undefined;

  return (
    <div className={cn("relative", className)}>
      {label ? <span className="field-label">{label}</span> : null}
      <button
        ref={triggerRef}
        type="button"
        className={cn(
          "field flex min-h-[40px] w-full items-center justify-between gap-2 text-left text-sm",
          invalid && "border-negative",
          disabled && "cursor-not-allowed opacity-50",
          triggerClassName,
        )}
        onClick={() => (open ? close(true) : openPicker())}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel ?? label ?? placeholder}
      >
        <span className="min-w-0 flex-1 truncate">
          {selected ? (
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate text-ink">
                {selected.lastName} {selected.firstName}
              </span>
              {selected.level ? (
                <CategoryText
                  category={selected.level}
                  className="hidden shrink-0 text-[0.6rem] uppercase tracking-[0.08em] sm:inline-flex"
                />
              ) : null}
              {selected.isPlaceholder ? (
                <span className="hidden shrink-0 text-[0.56rem] uppercase tracking-[0.1em] text-warning sm:inline">
                  заготовка
                </span>
              ) : null}
            </span>
          ) : (
            <span className="text-ink-faint">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={cn("size-3.5 shrink-0 text-ink-faint transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      {open && position && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              className="flex flex-col border border-line-strong bg-surface text-ink"
              style={panelStyle}
              data-player-picker-panel=""
            >
              <div className="relative shrink-0 border-b border-line">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-label={searchPlaceholder}
                  aria-activedescendant={
                    filtered[activeIndex] ? `${optionIdPrefix}-${filtered[activeIndex].id}` : undefined
                  }
                  className="w-full border-0 bg-transparent py-2.5 pl-9 pr-9 text-sm text-ink placeholder:text-ink-faint focus:outline-none"
                  placeholder={searchPlaceholder}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={onSearchKeyDown}
                  autoComplete="off"
                  spellCheck={false}
                />
                {query ? (
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center text-ink-faint transition-colors hover:text-ink"
                    onClick={() => {
                      setQuery("");
                      setActiveIndex(0);
                      inputRef.current?.focus();
                    }}
                    aria-label="Очистить поиск"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-divider px-3 py-1.5 text-[0.56rem] uppercase tracking-[0.12em] text-ink-faint">
                <span>
                  Найдено: <span className="tabular-nums text-ink-muted">{filtered.length}</span>
                </span>
                <span className="hidden sm:inline">↑↓ выбор · Enter</span>
              </div>
              <div
                id={listId}
                role="listbox"
                aria-label={ariaLabel ?? label ?? placeholder}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
              >
                {value && clearLabel ? (
                  <button
                    type="button"
                    role="option"
                    aria-selected={false}
                    className="flex w-full items-center border-b border-divider px-3 py-2 text-left text-[0.7rem] text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
                    onClick={() => choose("")}
                  >
                    {clearLabel}
                  </button>
                ) : null}
                {filtered.length === 0 ? (
                  <div className="px-3 py-4 text-xs leading-relaxed text-ink-muted">
                    <p className="font-medium text-ink">{emptyText}</p>
                    <p className="mt-1">
                      {trimmedQuery
                        ? "Проверьте раскладку или начните вводить фамилию, имя, город или категорию."
                        : "Список игроков пуст."}
                    </p>
                  </div>
                ) : (
                  filtered.map((player, index) => {
                    const active = index === activeIndex;
                    const isSelected = player.id === value;
                    const categoryName = player.level
                      ? CATEGORY_BY_SLUG[player.level as CategorySlug]?.name ?? player.level
                      : null;
                    return (
                      <button
                        key={player.id}
                        id={`${optionIdPrefix}-${player.id}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        className={cn(
                          "flex w-full items-start justify-between gap-2 border-b border-divider px-3 py-2 text-left transition-colors last:border-b-0",
                          active ? "bg-surface-hover" : "hover:bg-surface-hover",
                        )}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => choose(player.id)}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="truncate text-[0.78rem] font-medium text-ink">
                              {player.lastName} {player.firstName}
                            </span>
                            {player.isPlaceholder ? (
                              <span className="text-[0.54rem] uppercase tracking-[0.1em] text-warning">
                                заготовка
                              </span>
                            ) : null}
                            {player.hint ? (
                              <span className="text-[0.56rem] uppercase tracking-[0.08em] text-positive">
                                {player.hint}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.62rem] text-ink-muted">
                            {categoryName ? (
                              <CategoryText category={player.level!} className="text-[0.62rem]" />
                            ) : null}
                            {typeof player.rating === "number" ? (
                              <span className="tabular-nums">рейтинг {formatRating(player.rating)}</span>
                            ) : null}
                            {player.city ? <span>{player.city}</span> : null}
                            {player.email ? <span className="truncate">{player.email}</span> : null}
                          </span>
                        </span>
                        {isSelected ? (
                          <Check className="mt-0.5 size-3.5 shrink-0 text-ink" aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
