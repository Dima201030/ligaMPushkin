import { describe, expect, it } from "vitest";
import {
  buildBracketSourceEntries,
  formatPairBracketName,
  isPairTournamentType,
  unitLabel,
} from "./bracket-entries";

describe("bracket-entries", () => {
  it("detects pair tournament types", () => {
    expect(isPairTournamentType("doubles")).toBe(true);
    expect(isPairTournamentType("mixed")).toBe(true);
    expect(isPairTournamentType("singles")).toBe(false);
    expect(isPairTournamentType("teams")).toBe(false);
  });

  it("formats pair names with both partners", () => {
    expect(
      formatPairBracketName(
        { lastName: "Лангабарди", firstName: "Михаил" },
        { lastName: "Судаков", firstName: "Андрей" },
      ),
    ).toBe("Лангабарди М. / Судаков А.");
  });

  it("builds one entry per complete pair and skips incomplete", () => {
    const { entries, incompletePairs } = buildBracketSourceEntries(
      [
        {
          playerId: "p1",
          partnerId: "p2",
          seed: 1,
          player: { firstName: "Михаил", lastName: "Лангабарди", rating: 1400 },
          partner: { firstName: "Андрей", lastName: "Судаков", rating: 1600 },
        },
        {
          playerId: "p3",
          lookingForPartner: true,
          player: { firstName: "Иван", lastName: "Петров", rating: 1200 },
        },
      ],
      "doubles",
    );
    expect(incompletePairs).toBe(1);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.name).toBe("Лангабарди М. / Судаков А.");
    expect(entries[0]?.partnerId).toBe("p2");
    expect(entries[0]?.rating).toBe(1500);
  });

  it("keeps singles as one player per registration", () => {
    const { entries, incompletePairs } = buildBracketSourceEntries(
      [
        {
          playerId: "p1",
          player: { firstName: "Иван", lastName: "Петров", rating: 1300 },
        },
      ],
      "singles",
    );
    expect(incompletePairs).toBe(0);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.name).toBe("Петров И.");
    expect(entries[0]?.rating).toBe(1300);
  });

  it("labels units in Russian", () => {
    expect(unitLabel(4, true)).toBe("4 пары");
    expect(unitLabel(4, false)).toBe("4 игрока");
    expect(unitLabel(5, true)).toBe("5 пар");
  });
});
