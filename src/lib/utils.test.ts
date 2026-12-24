import { describe, expect, it } from "vitest";
import {
  daysUntil,
  formatClubName,
  formatCourtLabel,
  formatPublicCopy,
  formatRating,
  initials,
  publicPlayerName,
  publicPlayerNameLines,
  plural,
  pluralizeClubs,
  pluralizePlayers,
  publicCity,
  publicPhone,
  readingTimeLabel,
  winRate,
} from "./utils";
import { hideFinishedTournamentOpenPlaque } from "./domain";

describe("publicCity", () => {
  it("hides legacy club city values", () => {
    expect(publicCity("Пушкин")).toBe("");
    expect(publicCity("Санкт-Петербург")).toBe("");
    expect(publicCity("Pushkin")).toBe("");
  });

  it("keeps real cities and trims them", () => {
    expect(publicCity(" Москва ")).toBe("Москва");
    expect(publicCity("Казань")).toBe("Казань");
  });

  it("handles empty values", () => {
    expect(publicCity("")).toBe("");
    expect(publicCity("   ")).toBe("");
    expect(publicCity(null)).toBe("");
    expect(publicCity(undefined)).toBe("");
  });
});

describe("publicPhone", () => {
  it("hides synthetic and placeholder phones", () => {
    expect(publicPhone("+79990001122")).toBe("");
    expect(publicPhone("+7 911 000-00-34")).toBe("");
    expect(publicPhone("123")).toBe("");
  });

  it("keeps plausible numbers", () => {
    expect(publicPhone("+7 921 555-12-34")).toBe("+7 921 555-12-34");
  });
});

describe("plural", () => {
  it("selects the Russian form", () => {
    expect(plural(1, "игрок", "игрока", "игроков")).toBe("игрок");
    expect(plural(2, "игрок", "игрока", "игроков")).toBe("игрока");
    expect(plural(5, "игрок", "игрока", "игроков")).toBe("игроков");
    expect(plural(11, "игрок", "игрока", "игроков")).toBe("игроков");
    expect(plural(21, "игрок", "игрока", "игроков")).toBe("игрок");
  });
});

describe("pluralizePlayers", () => {
  it("formats player counts", () => {
    expect(pluralizePlayers(1)).toBe("1 игрок");
    expect(pluralizePlayers(3)).toBe("3 игрока");
    expect(pluralizePlayers(12)).toBe("12 игроков");
  });
});

describe("pluralizeClubs", () => {
  it("formats club counts", () => {
    expect(pluralizeClubs(1)).toBe("1 клуб");
    expect(pluralizeClubs(3)).toBe("3 клуба");
    expect(pluralizeClubs(5)).toBe("5 клубов");
  });
});

describe("readingTimeLabel", () => {
  it("uses the Russian minute form", () => {
    expect(readingTimeLabel(1)).toBe("1 минута чтения");
    expect(readingTimeLabel(2)).toBe("2 минуты чтения");
    expect(readingTimeLabel(5)).toBe("5 минут чтения");
  });
});

describe("public player display", () => {
  it("hides placeholder dashes without renaming the stored parts", () => {
    expect(publicPlayerName({ firstName: "-", lastName: "Пенькова" })).toBe("Пенькова");
    expect(publicPlayerName({ firstName: "Роман", lastName: "-" })).toBe("Роман");
    expect(initials("-", "Пенькова")).toBe("ПЕ");
    expect(initials("Роман", "-")).toBe("РО");
    expect(initials("Ольга", "Боловинйцева")).toBe("ОБ");
    expect(publicPlayerNameLines({ firstName: "Алексей", lastName: "Кожурякин" })).toEqual(["Алексей", "Кожурякин"]);
    expect(publicPlayerNameLines({ firstName: "-", lastName: "Пенькова" })).toEqual(["Пенькова", ""]);
    expect(publicPlayerNameLines({ firstName: "Роман", lastName: "-" })).toEqual(["Роман", ""]);
  });
});

describe("formatClubName", () => {
  it("replaces straight quotes with ёлочки", () => {
    expect(formatClubName('Отель "Олимп"')).toBe("Отель «Олимп»");
    expect(formatClubName("Mr. Pushkin")).toBe("Mr. Pushkin");
  });
});

describe("formatCourtLabel", () => {
  it("names a numeric court", () => {
    expect(formatCourtLabel("1")).toBe("Корт 1");
    expect(formatCourtLabel("Хард 3")).toBe("Хард 3");
  });
});

describe("formatPublicCopy", () => {
  it("formats a bare phone and a compact price", () => {
    expect(formatPublicCopy("Записываться по номеру: 89623838933")).toBe(
      "Записываться по номеру: 8 962 383-89-33.",
    );
    expect(formatPublicCopy("Отпразднуем! 🎾")).toBe("Отпразднуем! 🎾");
    expect(formatPublicCopy("Участник — 6000₽")).toBe("Участник — 6\u00a0000\u00a0₽.");
    expect(formatPublicCopy("Полуфиналы и финал")).toBe("Полуфиналы и финал.");
    expect(formatPublicCopy("Матч сыгран.")).toBe("Матч сыгран.");
  });
});

describe("winRate", () => {
  it("returns 0 without matches", () => {
    expect(winRate(0, 0)).toBe(0);
  });

  it("computes the percentage", () => {
    expect(winRate(3, 1)).toBe(75);
    expect(winRate(1, 2)).toBe(33);
  });
});

describe("formatRating", () => {
  it("rounds Elo to a whole number", () => {
    expect(formatRating(1154.8671774055624)).toBe("1155");
    expect(formatRating(1215.6)).toBe("1216");
    expect(formatRating(1200)).toBe("1200");
  });
});

describe("hideFinishedTournamentOpenPlaque", () => {
  it("hides scheduled and live plaques only on a completed tournament", () => {
    expect(hideFinishedTournamentOpenPlaque("scheduled", "completed")).toBe(true);
    expect(hideFinishedTournamentOpenPlaque("live", "completed")).toBe(true);
    expect(hideFinishedTournamentOpenPlaque("completed", "completed")).toBe(false);
    expect(hideFinishedTournamentOpenPlaque("scheduled", "live")).toBe(false);
    expect(hideFinishedTournamentOpenPlaque("live", "scheduled")).toBe(false);
  });
});

describe("daysUntil", () => {
  it("counts whole days ahead", () => {
    const inThreeDays = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    expect(daysUntil(inThreeDays)).toBe(3);
  });

  it("returns negative values for the past", () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    expect(daysUntil(yesterday)).toBe(-1);
  });
});
