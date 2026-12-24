/** Old public profile URLs that must keep working after an approved slug change. */
export const PLAYER_SLUG_REDIRECTS: Record<string, string> = {
  "kozhuryakin-andrei-07ff631d": "kozhuryakin-aleksei-07ff631d",
};

export function canonicalPlayerSlug(slug: string) {
  return PLAYER_SLUG_REDIRECTS[slug] ?? slug;
}
