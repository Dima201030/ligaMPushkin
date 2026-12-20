import { formatRating, plural } from "@/lib/utils";

const MATCH_REASONS: Record<string, string> = {
  "match result": "Результат матча",
  "match retire": "Отказ в матче",
  "match dq": "Дисквалификация в матче",
};

/** Human-readable reason for a stored rating/points event. Stored text stays unchanged. */
export function formatAwardReason(reason: string, kind?: string) {
  const raw = reason.trim();
  if (MATCH_REASONS[raw]) return MATCH_REASONS[raw];
  if (raw.startsWith("tournament ") || kind === "tournament") {
    return formatTournamentAwardReason(raw);
  }
  if (kind === "manual" && raw) return raw;
  if (kind === "import") return raw || "Импорт рейтинга";
  if (kind === "recalc") return raw || "Пересчёт рейтинга";
  return raw || "Начисление";
}

function formatTournamentAwardReason(reason: string) {
  const parts: string[] = [];
  const place = reason.match(/\bplace=(\d+)/);
  const wins = reason.match(/\bwins=(\d+)/);
  if (place) parts.push(`${place[1]} место`);
  if (wins) {
    const count = Number(wins[1]);
    parts.push(`${count} ${plural(count, "победа", "победы", "побед")}`);
  }
  if (/\bconsolation=true\b/.test(reason)) parts.push("утешительный этап");
  if (/\bwalkover_only=true\b/.test(reason)) parts.push("только технические победы");
  if (/\bdisqualified=true\b/.test(reason)) parts.push("дисквалификация");
  if (/\bdiscipline=doubles\b/.test(reason)) parts.push("парный разряд");
  if (parts.length === 0) return "Турнирные очки";
  return `Турнирные очки: ${parts.join(", ")}`;
}

/** Round a rating change the same way the public rating is shown. */
export function formatAwardAmount(pointsDelta: number, ratingDelta: number) {
  const parts: string[] = [];
  if (pointsDelta) {
    const sign = pointsDelta > 0 ? "+" : "";
    parts.push(`${sign}${pointsDelta} ${plural(Math.abs(pointsDelta), "очко", "очка", "очков")}`);
  }
  const roundedRating = Number(formatRating(ratingDelta));
  if (Number.isFinite(roundedRating) && roundedRating !== 0) {
    const sign = roundedRating > 0 ? "+" : "";
    parts.push(`${sign}${roundedRating} рейтинга`);
  }
  if (parts.length === 0) return "0";
  return parts.join(" · ");
}
