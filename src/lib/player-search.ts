import { CATEGORY_BY_SLUG } from "@/lib/domain";
import type { CategorySlug } from "@/lib/types";

/**
 * Minimal shape needed for smart player search. Extra fields are optional so
 * the same helper works for tournament rosters, placeholders and team forms.
 */
export interface SearchablePlayer {
  id: string;
  firstName: string;
  lastName: string;
  level?: string;
  city?: string;
  email?: string;
  phone?: string;
  isPlaceholder?: boolean;
}

const CATEGORY_ALIASES: Record<string, string> = {
  masters: "мастерс мастер",
  challenger: "челленджер челлендж",
  futures: "фьючерс фьючерсы",
  rookies: "руки новичок",
  beginners: "бегиннерс начинающие",
  newcomers: "ньюкамерс новички дебютанты",
};

export function normalizePlayerSearch(value: string): string {
  return value
    .toLocaleLowerCase("ru")
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function tokenize(value: string): string[] {
  const normalized = normalizePlayerSearch(value);
  return normalized ? normalized.split(" ") : [];
}

function pushField(
  fields: { tokens: string[]; weight: number }[],
  value: string | undefined,
  weight: number,
) {
  if (!value) return;
  const tokens = tokenize(value);
  if (tokens.length > 0) fields.push({ tokens, weight });
}

function playerFields(player: SearchablePlayer) {
  const fields: { tokens: string[]; weight: number }[] = [];
  // Names weigh more than secondary metadata so exact name matches rank first.
  pushField(fields, player.lastName, 1);
  pushField(fields, player.firstName, 1);
  pushField(fields, player.city, 0.5);
  pushField(fields, player.email, 0.5);
  pushField(fields, player.phone, 0.5);

  if (player.level) {
    const category = CATEGORY_BY_SLUG[player.level as CategorySlug];
    pushField(fields, player.level, 0.5);
    if (category) {
      pushField(fields, category.name, 0.5);
      pushField(fields, category.shortName, 0.4);
      pushField(fields, category.note, 0.35);
    }
    pushField(fields, CATEGORY_ALIASES[player.level], 0.5);
  }

  if (player.isPlaceholder) {
    pushField(fields, "заготовка без аккаунта", 0.5);
  }
  return fields;
}

function tokenScore(token: string, word: string): number {
  if (word === token) return 100;
  if (word.startsWith(token)) return 70;
  if (token.length >= 3 && word.includes(token)) return 30;
  return 0;
}

/**
 * Returns a relevance score for a player or null when the query does not match.
 * Query tokens can be given in any order, match word prefixes, ignore «ё/е»
 * and punctuation, and include initials (`и с` → «Иван Сидоров»), city,
 * category, email or phone digits.
 */
export function playerSearchScore(query: string, player: SearchablePlayer): number | null {
  const normalizedQuery = normalizePlayerSearch(query);
  if (!normalizedQuery) return 0;
  const queryTokens = normalizedQuery.split(" ").filter(Boolean);
  if (queryTokens.length === 0) return 0;

  const fields = playerFields(player);
  if (fields.length === 0) return null;

  let total = 0;
  for (const token of queryTokens) {
    let best = 0;
    for (const field of fields) {
      for (const word of field.tokens) {
        const score = tokenScore(token, word);
        if (score > 0) best = Math.max(best, score * field.weight);
      }
    }
    if (best <= 0) return null;
    total += best;
  }

  const lastName = normalizePlayerSearch(player.lastName);
  const firstName = normalizePlayerSearch(player.firstName);
  if (
    normalizedQuery === `${lastName} ${firstName}` ||
    normalizedQuery === `${firstName} ${lastName}`
  ) {
    total += 500;
  }

  return total;
}

export function searchPlayers<T extends SearchablePlayer>(players: T[], query: string): T[] {
  if (!normalizePlayerSearch(query)) return players;
  const scored: { player: T; score: number }[] = [];
  for (const player of players) {
    const score = playerSearchScore(query, player);
    if (score !== null) scored.push({ player, score });
  }
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return `${a.player.lastName} ${a.player.firstName}`.localeCompare(
      `${b.player.lastName} ${b.player.firstName}`,
      "ru",
    );
  });
  return scored.map((item) => item.player);
}
