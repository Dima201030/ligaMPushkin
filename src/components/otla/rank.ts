import type { RankingRow } from "@/lib/api/rankings";
import { publicCity, publicPlayerName } from "@/lib/utils";
import { categoryName, playerInitials } from "./helpers";
import type { OtlaRankRow } from "./OtlaRatingBoard";

export function toRankRows(rows: RankingRow[]): OtlaRankRow[] {
  return rows.map((row) => ({
    position: row.position,
    previousPosition: row.previousPosition,
    playerId: row.playerId,
    slug: row.player.slug,
    name: publicPlayerName(row.player),
    club: publicCity(row.player.city),
    cat: categoryName(row.category),
    catSlug: row.category,
    initials: playerInitials(row.player.firstName, row.player.lastName),
    points: row.points,
    elo: row.rating,
    tournaments: row.player.tournamentsCount,
  }));
}
