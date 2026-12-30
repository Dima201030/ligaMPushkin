import { publicCategoryName, publicTournamentCategoryLabel, TYPE_BY_VALUE } from "@/lib/domain";
import { tournamentOccupiedCount } from "@/lib/api/tournaments";
import type { CategorySlug, Tournament } from "@/lib/types";
import { formatClubName, formatMoney, formatNumber, initials, plural } from "@/lib/utils";
import { userMediaSrc } from "@/lib/media";
import { mockPhoto } from "./icons";

const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

export function monthShort(value: string) {
  return MONTHS_SHORT[new Date(value).getMonth()];
}

export function monthGenitive(value: string) {
  return MONTHS_GEN[new Date(value).getMonth()];
}

export function dayNum(value: string) {
  return String(new Date(value).getDate()).padStart(2, "0");
}

export function yearNum(value: string) {
  return String(new Date(value).getFullYear());
}

export function categoryName(slug: CategorySlug | string) {
  return publicCategoryName(slug);
}

export function tournamentCategoryLabel(title: string, slug: CategorySlug | string) {
  return publicTournamentCategoryLabel(title, slug);
}

export function playerInitials(first: string, last: string) {
  return initials(first, last);
}

export function tournamentCover(tournament: Tournament, index = 0) {
  return userMediaSrc(tournament.coverUrl) ?? mockPhoto(index);
}

export function hasUploadedCover(coverUrl?: string | null) {
  return Boolean(userMediaSrc(coverUrl));
}

export function occupied(tournament: Tournament) {
  return tournamentOccupiedCount(tournament);
}

export function freeSpots(tournament: Tournament) {
  return Math.max(0, tournament.maxParticipants - occupied(tournament));
}

export function clubLabel(tournament: Tournament) {
  return formatClubName(tournament.clubName || tournament.venue.name);
}

export function spotsLabel(tournament: Tournament) {
  if (tournament.status === "cancelled") return "отменён";
  if (tournament.status === "completed") return "завершён";
  const free = freeSpots(tournament);
  const pairs = tournament.type === "doubles" || tournament.type === "mixed";
  if (free <= 0) return "лист ожидания";
  if (pairs) return `${free} ${plural(free, "пара", "пары", "пар")} свободно`;
  return `${free} ${plural(free, "место", "места", "мест")} свободно`;
}

export function capacityLabel(tournament: Tournament) {
  const pairs = tournament.type === "doubles" || tournament.type === "mixed";
  return `${tournament.maxParticipants} ${
    pairs
      ? plural(tournament.maxParticipants, "пара", "пары", "пар")
      : plural(tournament.maxParticipants, "игрок", "игрока", "игроков")
  }`;
}

export function feeLabel(tournament: Tournament) {
  if (!tournament.entryFee) return "без взноса";
  const unit = tournament.type === "doubles" || tournament.type === "mixed" ? " с пары" : "";
  return `Взнос ${formatMoney(tournament.entryFee)}${unit}`;
}

export function typeLabel(tournament: Tournament) {
  return TYPE_BY_VALUE[tournament.type]?.label ?? tournament.type;
}

export function fillPercent(tournament: Tournament) {
  if (!tournament.maxParticipants) return 0;
  return Math.min(100, Math.round((occupied(tournament) / tournament.maxParticipants) * 100));
}

export function fmt(n: number) {
  return formatNumber(n);
}

export function isUpcomingStatus(status: Tournament["status"]) {
  return status !== "completed" && status !== "cancelled" && status !== "draft";
}
