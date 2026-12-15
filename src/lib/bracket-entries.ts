import type { CategorySlug } from "@/lib/types";

export type BracketPlayerBrief = {
  id: string;
  firstName: string;
  lastName: string;
  slug?: string;
  category?: CategorySlug | string;
  rating?: number;
};

export type BracketSourceEntry = {
  playerId: string;
  partnerId?: string;
  name: string;
  seed?: number;
  rating: number;
  lookingForPartner?: boolean;
  player?: BracketPlayerBrief;
  partner?: BracketPlayerBrief | null;
};

type RegistrationLike = {
  playerId: string;
  partnerId?: string;
  lookingForPartner?: boolean;
  seed?: number;
  player?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    slug?: string;
    category?: CategorySlug | string;
    rating?: number;
  };
  partner?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    slug?: string;
    category?: CategorySlug | string;
    rating?: number;
  } | null;
};

export function isPairTournamentType(type: string): boolean {
  return type === "doubles" || type === "mixed";
}

export function formatBracketPlayerName(
  lastName?: string,
  firstName?: string,
  fallback = "—",
): string {
  const last = (lastName ?? "").trim();
  const first = (firstName ?? "").trim();
  if (!last && !first) return fallback;
  if (!first) return last;
  return `${last} ${first.charAt(0)}.`;
}

export function formatPairBracketName(
  player?: { lastName?: string; firstName?: string } | null,
  partner?: { lastName?: string; firstName?: string } | null,
  fallbackPlayerId?: string,
): string {
  const primary = formatBracketPlayerName(
    player?.lastName,
    player?.firstName,
    fallbackPlayerId ?? "—",
  );
  if (!partner) return primary;
  const secondary = formatBracketPlayerName(partner.lastName, partner.firstName, "");
  return secondary ? `${primary} / ${secondary}` : primary;
}

function toBrief(
  id: string,
  source?: RegistrationLike["player"] | RegistrationLike["partner"],
): BracketPlayerBrief {
  return {
    id: source?.id ?? id,
    firstName: source?.firstName ?? "",
    lastName: source?.lastName ?? "",
    slug: source?.slug,
    category: source?.category,
    rating: source?.rating ?? 0,
  };
}

/** Build studio entries: one registration = one seed unit (player or pair). */
export function buildBracketSourceEntries(
  registrations: RegistrationLike[],
  tournamentType: string,
): { entries: BracketSourceEntry[]; incompletePairs: number } {
  const pairType = isPairTournamentType(tournamentType);
  const entries: BracketSourceEntry[] = [];
  let incompletePairs = 0;

  for (const registration of registrations) {
    const player = toBrief(registration.playerId, registration.player);
    if (pairType) {
      if (!registration.partnerId) {
        incompletePairs += 1;
        continue;
      }
      const partner = toBrief(registration.partnerId, registration.partner);
      const playerRating = player.rating ?? 0;
      const partnerRating = partner.rating ?? 0;
      entries.push({
        playerId: registration.playerId,
        partnerId: registration.partnerId,
        name: formatPairBracketName(player, partner, registration.playerId),
        seed: registration.seed,
        rating: Math.round((playerRating + partnerRating) / 2),
        player,
        partner,
      });
      continue;
    }

    entries.push({
      playerId: registration.playerId,
      name: formatBracketPlayerName(player.lastName, player.firstName, registration.playerId),
      seed: registration.seed,
      rating: player.rating ?? 0,
      player,
    });
  }

  return { entries, incompletePairs };
}

export function unitLabel(count: number, pairType: boolean): string {
  if (pairType) {
    if (count === 1) return "1 пара";
    if (count >= 2 && count <= 4) return `${count} пары`;
    return `${count} пар`;
  }
  if (count === 1) return "1 игрок";
  if (count >= 2 && count <= 4) return `${count} игрока`;
  return `${count} игроков`;
}
