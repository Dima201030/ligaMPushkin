const CLUB_COVERS: Record<string, string> = {
  "mr-pushkin": "/images/club/courts-wide.webp",
  olimp: "/images/club/courts-aerial.webp",
  "territoria-sporta": "/images/club/adult-tournament.webp",
};

const FALLBACKS = [
  "/images/club/courts-wide.webp",
  "/images/club/courts-aerial.webp",
  "/images/club/adult-tournament.webp",
  "/images/club/coaching.webp",
  "/images/club/trophy-presentation.webp",
  "/images/club/fitness-training.webp",
];

/** Existing club photos until dedicated shots arrive. Names stay data-driven. */
export function clubCoverSrc(slug: string, index = 0): string {
  return CLUB_COVERS[slug] ?? FALLBACKS[index % FALLBACKS.length];
}
