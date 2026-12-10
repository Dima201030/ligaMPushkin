/**
 * Persistent state for in-interface tips, modelled after Apple TipKit:
 * a tip is shown up to `maxShows` times, can be dismissed, and can be
 * invalidated for good once the user completes the explained action.
 *
 * Kept framework-free so it can run in the browser and in tests.
 */

export const TIPS_STORAGE_KEY = "pairly_tips_v1";
export const TIPS_VERSION = 1;

export type TipStatus = "pending" | "shown" | "dismissed" | "completed";

export type TipRecord = {
  status: TipStatus;
  /** How many times the tip was actually rendered. */
  shows: number;
  /** Timestamp of the last render, ms since epoch. */
  lastShownAt: number | null;
  /** Timestamp of the last status change, ms since epoch. */
  changedAt: number | null;
};

export type TipState = {
  version: typeof TIPS_VERSION;
  tips: Record<string, TipRecord>;
};

export type TipRules = {
  /** Total renders allowed. Default 1, as in TipKit. */
  maxShows?: number;
  /** Minimum gap between renders of the same tip. */
  cooldownMs?: number;
  /** How long a dismissal lasts. Omit for a permanent dismissal. */
  dismissedForMs?: number | null;
};

export type TipStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const DEFAULT_TIP_RULES: Required<Pick<TipRules, "maxShows" | "cooldownMs">> & {
  dismissedForMs: number | null;
} = {
  maxShows: 1,
  cooldownMs: 0,
  dismissedForMs: null,
};

export function emptyTipState(): TipState {
  return { version: TIPS_VERSION, tips: {} };
}

function memoryStorage(): TipStorage {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

let fallbackStorage: TipStorage | null = null;

function resolveStorage(storage?: TipStorage | null): TipStorage {
  if (storage) return storage;
  if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  fallbackStorage ??= memoryStorage();
  return fallbackStorage;
}

function isTipRecord(value: unknown): value is TipRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    (record.status === "pending" ||
      record.status === "shown" ||
      record.status === "dismissed" ||
      record.status === "completed") &&
    typeof record.shows === "number" &&
    (record.lastShownAt === null || typeof record.lastShownAt === "number") &&
    (record.changedAt === null || typeof record.changedAt === "number")
  );
}

export function parseTipState(raw: string | null): TipState {
  if (!raw) return emptyTipState();
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return emptyTipState();
    const candidate = parsed as { version?: unknown; tips?: unknown };
    if (candidate.version !== TIPS_VERSION) return emptyTipState();
    if (!candidate.tips || typeof candidate.tips !== "object") return emptyTipState();
    const tips: Record<string, TipRecord> = {};
    for (const [id, record] of Object.entries(candidate.tips)) {
      if (isTipRecord(record)) tips[id] = record;
    }
    return { version: TIPS_VERSION, tips };
  } catch {
    return emptyTipState();
  }
}

export function readTipState(storage?: TipStorage | null): TipState {
  try {
    return parseTipState(resolveStorage(storage).getItem(TIPS_STORAGE_KEY));
  } catch {
    return emptyTipState();
  }
}

type Listener = () => void;
const listeners = new Set<Listener>();

/** Subscribes to state changes made in this tab. Returns an unsubscribe function. */
export function subscribeTips(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) listener();
}

export function writeTipState(state: TipState, storage?: TipStorage | null): TipState {
  try {
    resolveStorage(storage).setItem(TIPS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage can be full or blocked; the session still works */
  }
  emit();
  return state;
}

function withRecord(
  id: string,
  updater: (record: TipRecord | undefined) => TipRecord | null,
  storage?: TipStorage | null,
): TipState {
  const state = readTipState(storage);
  const next = updater(state.tips[id]);
  if (next) state.tips[id] = next;
  else delete state.tips[id];
  return writeTipState(state, storage);
}

export function getTipRecord(id: string, storage?: TipStorage | null): TipRecord | undefined {
  return readTipState(storage).tips[id];
}

export function shouldShowTip(
  id: string,
  rules: TipRules = {},
  now: number = Date.now(),
  storage?: TipStorage | null,
): boolean {
  return shouldShowTipInState(id, readTipState(storage), rules, now);
}

export function shouldShowTipInState(
  id: string,
  state: TipState,
  rules: TipRules = {},
  now: number = Date.now(),
): boolean {
  const record = state.tips[id];
  if (!record || record.status === "pending") return true;
  if (record.status === "completed") return false;

  const maxShows = rules.maxShows ?? DEFAULT_TIP_RULES.maxShows;
  const cooldownMs = rules.cooldownMs ?? DEFAULT_TIP_RULES.cooldownMs;

  if (record.status === "dismissed") {
    const dismissedForMs = rules.dismissedForMs ?? DEFAULT_TIP_RULES.dismissedForMs;
    if (dismissedForMs === null) return false;
    if (record.changedAt === null) return false;
    return now - record.changedAt >= dismissedForMs;
  }

  if (record.shows >= maxShows) return false;
  if (record.lastShownAt !== null && now - record.lastShownAt < cooldownMs) return false;
  return true;
}

export function markTipShown(
  id: string,
  now: number = Date.now(),
  storage?: TipStorage | null,
): TipState {
  return withRecord(
    id,
    (record) => ({
      status: "shown",
      shows: (record?.shows ?? 0) + 1,
      lastShownAt: now,
      changedAt: now,
    }),
    storage,
  );
}

export function dismissTip(
  id: string,
  now: number = Date.now(),
  storage?: TipStorage | null,
): TipState {
  return withRecord(
    id,
    (record) => ({
      status: "dismissed",
      shows: record?.shows ?? 0,
      lastShownAt: record?.lastShownAt ?? null,
      changedAt: now,
    }),
    storage,
  );
}

export function completeTip(
  id: string,
  now: number = Date.now(),
  storage?: TipStorage | null,
): TipState {
  return withRecord(
    id,
    (record) => ({
      status: "completed",
      shows: record?.shows ?? 0,
      lastShownAt: record?.lastShownAt ?? null,
      changedAt: now,
    }),
    storage,
  );
}

export function resetTip(id: string, storage?: TipStorage | null): TipState {
  return withRecord(id, () => null, storage);
}

export function resetAllTips(storage?: TipStorage | null): TipState {
  return writeTipState(emptyTipState(), storage);
}
