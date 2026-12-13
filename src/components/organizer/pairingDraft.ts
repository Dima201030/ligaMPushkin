import type { TeamRubber } from "@/lib/types";

export type PairingDraftRow = {
  homePlayerId: string;
  homePartnerId: string;
  awayPlayerId: string;
  awayPartnerId: string;
};

export type PairingDraft = Record<number, PairingDraftRow>;

/** Build / refresh «Кто с кем» draft from tie rubbers (API may hydrate from match_sides). */
export function pairingDraftFromRubbers(
  rubbers: TeamRubber[],
  existing?: PairingDraft,
): PairingDraft {
  const next: PairingDraft = { ...(existing ?? {}) };
  for (const rubber of rubbers) {
    const fromRubber: PairingDraftRow = {
      homePlayerId: rubber.home[0]?.playerId ?? "",
      homePartnerId: rubber.home[1]?.playerId ?? "",
      awayPlayerId: rubber.away[0]?.playerId ?? "",
      awayPartnerId: rubber.away[1]?.playerId ?? "",
    };
    const cur = next[rubber.position];
    if (!cur) {
      next[rubber.position] = fromRubber;
      continue;
    }
    next[rubber.position] = {
      homePlayerId: cur.homePlayerId || fromRubber.homePlayerId,
      homePartnerId: cur.homePartnerId || fromRubber.homePartnerId,
      awayPlayerId: cur.awayPlayerId || fromRubber.awayPlayerId,
      awayPartnerId: cur.awayPartnerId || fromRubber.awayPartnerId,
    };
  }
  return next;
}
