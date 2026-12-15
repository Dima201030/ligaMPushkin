import { describe, expect, it } from "vitest";
import { normalizePlayerSearch, playerSearchScore, searchPlayers, type SearchablePlayer } from "./player-search";

const players: SearchablePlayer[] = [
  {
    id: "1",
    firstName: "Иван",
    lastName: "Сидоров",
    level: "futures",
    city: "Казань",
    email: "ivan@example.com",
    phone: "+7 912 345-67-89",
  },
  {
    id: "2",
    firstName: "Сергей",
    lastName: "Иванов",
    level: "masters",
    city: "Москва",
    email: "sergey@example.com",
    phone: "+7 903 111-22-33",
  },
  {
    id: "3",
    firstName: "Анна",
    lastName: "Ёлкина",
    level: "beginners",
    isPlaceholder: true,
  },
];

describe("player search", () => {
  it("normalizes case, ё and punctuation", () => {
    expect(normalizePlayerSearch("  Ёлкина, Анна! ")).toBe("елкина анна");
  });

  it("matches tokens in any order and by prefix", () => {
    expect(searchPlayers(players, "сидоров иван").map((p) => p.id)).toEqual(["1"]);
    expect(searchPlayers(players, "иван").map((p) => p.id)).toEqual(["1", "2"]);
    expect(searchPlayers(players, "сидор").map((p) => p.id)).toEqual(["1"]);
  });

  it("matches initials and ignores ё/е", () => {
    expect(new Set(searchPlayers(players, "и с").map((p) => p.id))).toEqual(new Set(["1", "2"]));
    expect(searchPlayers(players, "елкина").map((p) => p.id)).toEqual(["3"]);
  });

  it("searches city, email, phone and category aliases", () => {
    expect(searchPlayers(players, "казань").map((p) => p.id)).toEqual(["1"]);
    expect(searchPlayers(players, "sergey@").map((p) => p.id)).toEqual(["2"]);
    expect(searchPlayers(players, "912 345").map((p) => p.id)).toEqual(["1"]);
    expect(searchPlayers(players, "мастерс").map((p) => p.id)).toEqual(["2"]);
    expect(searchPlayers(players, "начинающие").map((p) => p.id)).toEqual(["3"]);
  });

  it("matches placeholders by tag", () => {
    expect(searchPlayers(players, "заготовка").map((p) => p.id)).toEqual(["3"]);
  });

  it("ranks exact full-name matches first", () => {
    const exact = playerSearchScore("сидоров иван", players[0]);
    const byFirst = playerSearchScore("иван", players[0]);
    expect(exact).not.toBeNull();
    expect(byFirst).not.toBeNull();
    expect(exact!).toBeGreaterThan(byFirst!);
    // «иван» matches Иванов by prefix, «сидоров иван» only matches Сидоров Иван.
    expect(searchPlayers(players, "сидоров иван")[0].id).toBe("1");
  });

  it("returns no results for unrelated queries", () => {
    expect(searchPlayers(players, "нетакого")).toEqual([]);
    expect(playerSearchScore("Cristiano", players[0])).toBeNull();
  });

  it("returns the original list for an empty query", () => {
    expect(searchPlayers(players, "   ")).toBe(players);
  });
});
