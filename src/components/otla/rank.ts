import type { RankingRow } from "@/lib/api/rankings";
import { publicCity } from "@/lib/utils";
import { categoryName, playerInitials } from "./helpers";
import type { OtlaRankRow } from "./OtlaRatingBoard";

export function toRankRows(rows: RankingRow[]): OtlaRankRow[] {
  return rows.map((row) => ({
    position: row.position,
    previousPosition: row.previousPosition,
    slug: row.player.slug,
    name: `${row.player.firstName} ${row.player.lastName}`,
    club: publicCity(row.player.city),
    cat: categoryName(row.category),
    catSlug: row.category,
    initials: playerInitials(row.player.firstName, row.player.lastName),
    points: row.points,
    elo: row.rating,
    tournaments: row.player.tournamentsCount,
  }));
}
