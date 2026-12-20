import { describe, expect, it } from "vitest";
import {
  mapTournament,
  showsRegistrationCapacity,
  tournamentFreeSpots,
  tournamentOccupiedCount,
  tournamentWaitlistCount,
} from "./tournaments";
import type { Tournament } from "@/lib/types";

const baseRaw = {
  id: "00000000-0000-4000-8000-000000000001",
  slug: "t",
  title: "Test",
  description: "",
  type: "doubles",
  category: "open",
  surface: "hard",
  format: "olympic",
  status: "registration_open",
  starts_at: "2026-01-01T00:00:00Z",
  registration_opens_at: "2025-12-01T00:00:00Z",
  registration_closes_at: "2025-12-31T00:00:00Z",
  venue: {
    id: "00000000-0000-4000-8000-000000000099",
    name: "Courts",
    address: "",
    courts: 4,
    surface: "hard",
  },
  entry_fee: 0,
  max_participants: 16,
  regulations: "",
  season: 2026,
};

describe("tournamentOccupiedCount", () => {
  it("maps confirmed_count and uses it when participants are empty", () => {
    const mapped = mapTournament({ ...baseRaw, confirmed_count: 5, waitlist_count: 2 });
    expect(mapped.confirmedCount).toBe(5);
    expect(mapped.waitlistCount).toBe(2);
    expect(mapped.participants).toEqual([]);
    expect(tournamentOccupiedCount(mapped)).toBe(5);
  });

  it("prefers participants when present (pending+confirmed only)", () => {
    const tournament = {
      ...mapTournament({ ...baseRaw, confirmed_count: 99 }),
      participants: [
        { playerId: "a", status: "confirmed", registeredAt: "" },
        { playerId: "b", status: "pending", registeredAt: "" },
        { playerId: "c", status: "waitlist", registeredAt: "" },
        { playerId: "d", status: "cancelled", registeredAt: "" },
      ],
    } as Tournament;
    expect(tournamentOccupiedCount(tournament)).toBe(2);
  });

  it("counts free seats and waitlist for registration plaques", () => {
    const mapped = mapTournament({ ...baseRaw, confirmed_count: 9, waitlist_count: 2, max_participants: 12 });
    expect(tournamentFreeSpots(mapped)).toBe(3);
    expect(tournamentWaitlistCount(mapped)).toBe(2);
    expect(showsRegistrationCapacity("registration_soon")).toBe(true);
    expect(showsRegistrationCapacity("registration_closed")).toBe(true);
    expect(showsRegistrationCapacity("live")).toBe(false);
  });
});
