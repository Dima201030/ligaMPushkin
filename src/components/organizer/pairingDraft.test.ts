import { describe, expect, it } from "vitest";
import { pairingDraftFromRubbers } from "./pairingDraft";
import type { TeamRubber } from "@/lib/types";

function rubber(
  position: number,
  home: string[],
  away: string[],
): TeamRubber {
  return {
    id: `r${position}`,
    position,
    kind: "doubles",
    label: `Пара ${position}`,
    home: home.map((playerId, index) => ({
      playerId,
      firstName: `H${index}`,
      lastName: playerId,
    })),
    away: away.map((playerId, index) => ({
      playerId,
      firstName: `A${index}`,
      lastName: playerId,
    })),
  };
}

describe("pairingDraftFromRubbers", () => {
  it("hydrates empty draft from rubber sides", () => {
    const draft = pairingDraftFromRubbers([
      rubber(1, ["h1", "h2"], ["a1", "a2"]),
      rubber(2, [], []),
    ]);
    expect(draft[1]).toEqual({
      homePlayerId: "h1",
      homePartnerId: "h2",
      awayPlayerId: "a1",
      awayPartnerId: "a2",
    });
    expect(draft[2]).toEqual({
      homePlayerId: "",
      homePartnerId: "",
      awayPlayerId: "",
      awayPartnerId: "",
    });
  });

  it("fills blank draft fields from rubber without wiping edits", () => {
    const draft = pairingDraftFromRubbers(
      [rubber(1, ["h1", "h2"], ["a1", "a2"])],
      {
        1: {
          homePlayerId: "edited",
          homePartnerId: "",
          awayPlayerId: "",
          awayPartnerId: "kept",
        },
      },
    );
    expect(draft[1].homePlayerId).toBe("edited");
    expect(draft[1].homePartnerId).toBe("h2");
    expect(draft[1].awayPlayerId).toBe("a1");
    expect(draft[1].awayPartnerId).toBe("kept");
  });
});
