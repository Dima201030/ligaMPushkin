import { describe, expect, it } from "vitest";
import { formatAwardAmount, formatAwardReason } from "./rating-award";

describe("formatAwardReason", () => {
  it("translates stored match and tournament reasons", () => {
    expect(formatAwardReason("match result", "match")).toBe("Результат матча");
    expect(
      formatAwardReason(
        "tournament wins=0 discipline=singles consolation=false walkover_only=false disqualified=false",
        "tournament",
      ),
    ).toBe("Турнирные очки: 0 побед");
    expect(
      formatAwardReason(
        "tournament wins=5 discipline=singles consolation=false walkover_only=false disqualified=false",
        "tournament",
      ),
    ).toBe("Турнирные очки: 5 побед");
  });

  it("keeps a manual reason as written", () => {
    expect(formatAwardReason("корректировка после проверки", "manual")).toBe(
      "корректировка после проверки",
    );
  });
});

describe("formatAwardAmount", () => {
  it("rounds rating changes to a whole number", () => {
    expect(formatAwardAmount(29, 0)).toBe("+29 очков");
    expect(formatAwardAmount(0, -13.7)).toBe("-14 рейтинга");
    expect(formatAwardAmount(0, 16.5)).toBe("+17 рейтинга");
  });
});
