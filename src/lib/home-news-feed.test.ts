import { describe, expect, it } from "vitest";
import type { Match, NewsPost, Tournament } from "@/lib/types";
import { buildHomeNewsFeed } from "./home-news-feed";

function news(partial: Partial<NewsPost> & Pick<NewsPost, "id" | "slug" | "title" | "publishedAt">): NewsPost {
  return {
    excerpt: "",
    body: [],
    coverUrl: "",
    tag: "OTLA",
    author: "",
    readingTime: 1,
    ...partial,
  };
}

function tournament(partial: Partial<Tournament> & Pick<Tournament, "id" | "slug" | "title" | "startsAt" | "status">): Tournament {
  return {
    description: "",
    type: "singles",
    category: "beginners",
    surface: "hard",
    format: "olympic",
    registrationOpensAt: partial.startsAt,
    registrationClosesAt: partial.startsAt,
    venue: { id: "v", name: "Корт", address: "", courts: 1, surface: "hard" },
    entryFee: 0,
    maxParticipants: 16,
    regulations: "",
    participants: [],
    season: 2026,
    clubSlug: "mr-pushkin",
    ...partial,
  };
}

function match(partial: Partial<Match> & Pick<Match, "id">): Match {
  return {
    tournamentId: "t1",
    tournamentSlug: "cup",
    tournamentTitle: "Кубок",
    type: "singles",
    stage: "Финал",
    round: "playoff",
    scheduledAt: "2026-12-20T12:00:00Z",
    status: "completed",
    side1: {
      playerIds: ["p1"],
      players: [{ id: "p1", firstName: "Анна", lastName: "Иванова" }],
    },
    side2: {
      playerIds: ["p2"],
      players: [{ id: "p2", firstName: "Мария", lastName: "Петрова" }],
    },
    winner: 1,
    isDoubles: false,
    score: "6:1",
    ...partial,
  };
}

describe("buildHomeNewsFeed", () => {
  const now = new Date("2026-12-30T12:00:00+03:00");

  it("omits a type that has no published item instead of inventing copy", () => {
    const feed = buildHomeNewsFeed({
      now,
      news: [
        news({
          id: "n1",
          slug: "story",
          title: "Клубный вечер на кортах",
          publishedAt: "2026-12-22T10:00:00Z",
        }),
      ],
      upcoming: [],
      completed: [],
      matches: [],
    });

    expect(feed.items.map((item) => item.kind)).toEqual(["story"]);
    expect(feed.items.some((item) => item.kind === "grand_slam")).toBe(false);
    expect(feed.items.every((item) => item.title !== "")).toBe(true);
    expect(JSON.stringify(feed)).not.toMatch(/Уимблдон|Australian Open|вымышлен/i);
  });

  it("prefers the current Moscow week and mixes kinds", () => {
    const feed = buildHomeNewsFeed({
      now,
      news: [
        news({
          id: "old-story",
          slug: "old-story",
          title: "Старая история сезона",
          publishedAt: "2026-12-16T10:00:00Z",
        }),
        news({
          id: "week-info",
          slug: "week-info",
          title: "Расписание турниров на первую половину 2027 года!",
          excerpt: "Публикуем календарь турниров",
          publishedAt: "2026-12-29T22:23:16Z",
        }),
      ],
      upcoming: [
        tournament({
          id: "u1",
          slug: "jan-cup",
          title: "Одиночный турнир (5 категория)",
          startsAt: "2027-01-10T09:00:00Z",
          status: "registration_open",
        }),
      ],
      completed: [
        tournament({
          id: "c1",
          slug: "nye",
          title: "Новогодний турнир (5 категория)",
          startsAt: "2026-12-20T09:00:00Z",
          status: "completed",
        }),
      ],
      matches: [match({ id: "m1", tournamentSlug: "nye", tournamentTitle: "Новогодний турнир (5 категория)" })],
    });

    expect(feed.items[0]?.id).toBe("news:week-info");
    const kinds = feed.items.map((item) => item.kind);
    expect(new Set(kinds).size).toBeGreaterThan(1);
    expect(kinds).toContain("info");
    expect(kinds).toContain("upcoming");
    expect(kinds).toContain("results");
    expect(kinds).toContain("match");
  });

  it("puts the soonest upcoming tournament ahead of later ones", () => {
    const feed = buildHomeNewsFeed({
      now,
      news: [],
      upcoming: [
        tournament({
          id: "late",
          slug: "may-cup",
          title: "Майский турнир",
          startsAt: "2027-05-23T09:00:00Z",
          status: "registration_open",
        }),
        tournament({
          id: "soon",
          slug: "jan-cup",
          title: "Январский турнир",
          startsAt: "2027-01-10T09:00:00Z",
          status: "registration_open",
        }),
      ],
      completed: [],
      matches: [],
    });

    expect(feed.items.map((item) => item.title)).toEqual(["Январский турнир", "Майский турнир"]);
  });

  it("shows the nearest upcoming tournament before an older upcoming news post", () => {
    const feed = buildHomeNewsFeed({
      now,
      news: [
        news({
          id: "soon-news",
          slug: "soon",
          title: "Новогодний турнир уже скоро !!!",
          publishedAt: "2026-12-16T09:54:49Z",
        }),
      ],
      upcoming: [
        tournament({
          id: "soon",
          slug: "jan-cup",
          title: "Январский турнир",
          startsAt: "2027-01-10T09:00:00Z",
          status: "registration_open",
        }),
      ],
      completed: [],
      matches: [],
    });

    expect(feed.items.map((item) => item.title)).toEqual(["Январский турнир", "Новогодний турнир уже скоро !!!"]);
  });

  it("links news to the article and results to the tournament page", () => {
    const feed = buildHomeNewsFeed({
      now,
      news: [
        news({
          id: "n1",
          slug: "kaliningrad",
          title: "Выезд в Калининград",
          publishedAt: "2026-12-22T17:00:00Z",
          coverUrl: "/api/files/cover-1",
        }),
      ],
      upcoming: [],
      completed: [
        tournament({
          id: "c1",
          slug: "nye",
          title: "Новогодний турнир",
          startsAt: "2026-12-20T09:00:00Z",
          status: "completed",
          coverUrl: "/api/files/tour-cover",
        }),
      ],
      matches: [match({ id: "m1", tournamentSlug: "nye", score: "6:4" })],
    });

    const article = feed.items.find((item) => item.id === "news:n1");
    const result = feed.items.find((item) => item.kind === "results");
    const played = feed.items.find((item) => item.kind === "match");
    expect(article?.href).toBe("/news/kaliningrad");
    expect(article?.imageUrl).toBe("/api/files/cover-1");
    expect(result?.href).toBe("/c/mr-pushkin/tournaments/nye");
    expect(played?.href).toBe("/c/mr-pushkin/tournaments/nye");
    expect(played?.title).toBe("Анна Иванова — Мария Петрова");
    expect(played?.excerpt).toContain("6:4");
  });

  it("skips matches without a stored score or with unresolved sides", () => {
    const feed = buildHomeNewsFeed({
      now,
      news: [],
      upcoming: [],
      completed: [],
      matches: [
        match({ id: "no-score", score: undefined }),
        match({
          id: "waiting",
          score: "6:0",
          side2: { playerIds: [], label: "Победитель R1M6" },
        }),
        match({ id: "bye", isBye: true, score: "6:0" }),
      ],
    });

    expect(feed.items).toEqual([]);
  });

  it("includes a Grand Slam slot only when a published news item exists", () => {
    const without = buildHomeNewsFeed({
      now,
      news: [
        news({
          id: "n1",
          slug: "local",
          title: "Клубный анонс",
          publishedAt: "2026-12-29T10:00:00Z",
        }),
      ],
      upcoming: [],
      completed: [],
      matches: [],
    });
    expect(without.items.some((item) => item.kind === "grand_slam")).toBe(false);

    const withSlam = buildHomeNewsFeed({
      now,
      news: [
        news({
          id: "gs",
          slug: "wimbledon",
          title: "Итоги Уимблдона",
          publishedAt: "2026-12-29T10:00:00Z",
        }),
      ],
      upcoming: [],
      completed: [],
      matches: [],
    });
    expect(withSlam.items).toHaveLength(1);
    expect(withSlam.items[0]?.kind).toBe("grand_slam");
    expect(withSlam.items[0]?.title).toBe("Итоги Уимблдона");
    expect(withSlam.items[0]?.href).toBe("/news/wimbledon");
  });

  it("prefers a stored final over an earlier playoff round", () => {
    const feed = buildHomeNewsFeed({
      now,
      news: [],
      upcoming: [],
      completed: [],
      matches: [
        match({ id: "r16", stage: "1/8 финала", score: "6:2" }),
        match({ id: "final", stage: "Финал", score: "6:1" }),
      ],
    });

    expect(feed.items[0]?.id).toBe("match:final");
    expect(feed.items[0]?.excerpt).toContain("6:1");
  });
});
