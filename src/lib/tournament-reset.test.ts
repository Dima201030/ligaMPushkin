import { describe, expect, it } from "vitest";
import { resetConfirmPhraseOk } from "./tournament-reset";

describe("resetConfirmPhraseOk", () => {
  it("rejects empty and wrong phrases", () => {
    expect(resetConfirmPhraseOk("", "Кубок")).toBe(false);
    expect(resetConfirmPhraseOk("   ", "Кубок")).toBe(false);
    expect(resetConfirmPhraseOk("сброс", "Кубок")).toBe(false);
    expect(resetConfirmPhraseOk("нет", "Кубок")).toBe(false);
  });

  it("accepts СБРОС or the tournament title", () => {
    expect(resetConfirmPhraseOk("СБРОС", "Кубок")).toBe(true);
    expect(resetConfirmPhraseOk("  СБРОС  ", "Кубок")).toBe(true);
    expect(resetConfirmPhraseOk("Кубок", "Кубок")).toBe(true);
    expect(resetConfirmPhraseOk("  Кубок ", "Кубок")).toBe(true);
  });
});
