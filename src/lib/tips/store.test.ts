import { describe, expect, it } from "vitest";
import {
  TIPS_STORAGE_KEY,
  completeTip,
  dismissTip,
  emptyTipState,
  markTipShown,
  parseTipState,
  readTipState,
  resetAllTips,
  resetTip,
  shouldShowTipInState,
  type TipStorage,
} from "./store";

function fakeStorage(seed?: string): TipStorage & { value: string | null } {
  const storage = {
    value: seed ?? null,
    getItem(key: string) {
      return key === TIPS_STORAGE_KEY ? storage.value : null;
    },
    setItem(key: string, value: string) {
      if (key === TIPS_STORAGE_KEY) storage.value = value;
    },
    removeItem(key: string) {
      if (key === TIPS_STORAGE_KEY) storage.value = null;
    },
  };
  return storage;
}

const NOW = 1_800_000_000_000;

describe("tip state parsing", () => {
  it("starts empty for missing or corrupt storage", () => {
    expect(readTipState(fakeStorage())).toEqual(emptyTipState());
    expect(parseTipState("{not json")).toEqual(emptyTipState());
    expect(parseTipState(JSON.stringify({ version: 99, tips: {} }))).toEqual(emptyTipState());
  });

  it("drops records with unknown status or broken fields", () => {
    const raw = JSON.stringify({
      version: 1,
      tips: {
        good: { status: "shown", shows: 1, lastShownAt: 1, changedAt: 1 },
        badStatus: { status: "flying", shows: 1, lastShownAt: 1, changedAt: 1 },
        noShows: { status: "shown", lastShownAt: 1, changedAt: 1 },
      },
    });
    const state = parseTipState(raw);
    expect(Object.keys(state.tips)).toEqual(["good"]);
  });
});

describe("tip visibility rules", () => {
  it("shows an unknown tip", () => {
    expect(shouldShowTipInState("intro", emptyTipState(), {}, NOW)).toBe(true);
  });

  it("defaults to a single render", () => {
    const state = markTipShown("intro", NOW);
    expect(shouldShowTipInState("intro", state, {}, NOW)).toBe(false);
  });

  it("respects maxShows and cooldown", () => {
    const rules = { maxShows: 3, cooldownMs: 1000 };
    let state = markTipShown("repeat", NOW);
    expect(shouldShowTipInState("repeat", state, rules, NOW + 500)).toBe(false);
    expect(shouldShowTipInState("repeat", state, rules, NOW + 1000)).toBe(true);
    state = markTipShown("repeat", NOW + 1000);
    state = markTipShown("repeat", NOW + 2000);
    expect(shouldShowTipInState("repeat", state, rules, NOW + 5000)).toBe(false);
  });

  it("hides a dismissed tip until its dismissal expires", () => {
    const state = dismissTip("intro", NOW);
    expect(shouldShowTipInState("intro", state, {}, NOW + 10_000)).toBe(false);
    expect(
      shouldShowTipInState("intro", state, { dismissedForMs: 60_000 }, NOW + 30_000),
    ).toBe(false);
    expect(
      shouldShowTipInState("intro", state, { dismissedForMs: 60_000 }, NOW + 60_000),
    ).toBe(true);
  });

  it("never shows a completed tip", () => {
    const state = completeTip("intro", NOW);
    expect(shouldShowTipInState("intro", state, { maxShows: 10 }, NOW + 1e9)).toBe(false);
  });
});

describe("tip state mutations", () => {
  it("persists renders and dismissals", () => {
    const storage = fakeStorage();
    markTipShown("intro", NOW, storage);
    expect(readTipState(storage).tips.intro?.shows).toBe(1);
    dismissTip("intro", NOW + 1, storage);
    expect(readTipState(storage).tips.intro?.status).toBe("dismissed");
  });

  it("resets one tip and all tips", () => {
    const storage = fakeStorage();
    markTipShown("one", NOW, storage);
    markTipShown("two", NOW, storage);
    resetTip("one", storage);
    expect(readTipState(storage).tips.one).toBeUndefined();
    expect(readTipState(storage).tips.two).toBeDefined();
    resetAllTips(storage);
    expect(readTipState(storage)).toEqual(emptyTipState());
  });
});
