import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

function namePart(value?: string | null) {
  const part = (value ?? "").trim();
  if (!part || part === "-" || part === "—" || part === "–") return "";
  return part;
}

export function initials(firstName: string, lastName: string) {
  const first = namePart(firstName);
  const last = namePart(lastName);
  if (first && last) return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  const only = first || last;
  return only ? only.slice(0, 2).toUpperCase() : "?";
}

export function fullName(player: { firstName: string; lastName: string }) {
  return `${player.firstName} ${player.lastName}`;
}

/** Public display name. Placeholder dashes stay in stored records and are hidden here. */
export function publicPlayerName(player: { firstName?: string | null; lastName?: string | null }) {
  return [namePart(player.firstName), namePart(player.lastName)].filter(Boolean).join(" ") || "Игрок";
}

/** Two-line public hero name. A missing part is omitted instead of repeating the other. */
export function publicPlayerNameLines(player: { firstName?: string | null; lastName?: string | null }) {
  const first = namePart(player.firstName);
  const last = namePart(player.lastName);
  if (first && last) return [first, last] as const;
  return [first || last || "Игрок", ""] as const;
}

const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

const WEEKDAYS = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

export function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateShort(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;
}

export function formatDateTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${formatDate(date)}, ${formatTime(date)}`;
}

export function formatTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function weekday(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return WEEKDAYS[date.getDay()];
}

export function formatDayMonth(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("ru-RU").format(value);
}

/** Show Elo as a whole number. Stored rating and math stay unchanged. */
export function formatRating(value: number) {
  if (!Number.isFinite(value)) return "—";
  return String(Math.round(value));
}

export function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
  return many;
}

export function winRate(wins: number, losses: number) {
  const total = wins + losses;
  if (!total) return 0;
  return Math.round((wins / total) * 100);
}

export function daysUntil(value: string) {
  const target = new Date(value);
  target.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  return diff;
}

export function relativeDeadline(value: string) {
  const days = daysUntil(value);
  if (days < 0) return "регистрация закрыта";
  if (days === 0) return "последний день";
  if (days === 1) return "остался 1 день";
  if (days < 5) return `осталось ${days} дня`;
  return `осталось ${days} дней`;
}

export function timeAgo(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.round(hours / 24);
  if (days === 1) return "вчера";
  if (days < 7) return `${days} дн назад`;
  return formatDateShort(date);
}

export function pluralizePlayers(count: number) {
  return `${count} ${plural(count, "игрок", "игрока", "игроков")}`;
}

export function pluralizeClubs(count: number) {
  return `${count} ${plural(count, "клуб", "клуба", "клубов")}`;
}

export function pluralizeTournaments(count: number) {
  return `${count} ${plural(count, "турнир", "турнира", "турниров")}`;
}

export function readingTimeLabel(minutes: number) {
  return `${minutes} ${plural(minutes, "минута", "минуты", "минут")} чтения`;
}

/** Display club names with ёлочки instead of straight quotes. Stored names stay unchanged. */
export function formatClubName(name?: string | null) {
  const value = (name ?? "").trim().replace(/\s+/g, " ");
  if (!value) return "";
  return value.replace(/"([^"]+)"/g, "«$1»").replace(/„([^“]+)“/g, "«$1»");
}

export function formatCourtLabel(court?: string | null) {
  const value = (court ?? "").trim();
  if (!value) return "";
  if (/^\d+$/.test(value)) return `Корт ${value}`;
  return value;
}

function formatRuPhoneDigits(digits: string, preferEight: boolean) {
  const national = digits.length === 11 ? digits.slice(1) : digits;
  if (national.length !== 10) return digits;
  const body = `${national.slice(0, 3)} ${national.slice(3, 6)}-${national.slice(6, 8)}-${national.slice(8)}`;
  return preferEight ? `8 ${body}` : `+7 ${body}`;
}

/** Format phones and ruble amounts in stored tournament copy at render time. */
export function formatPublicCopy(text?: string | null) {
  const source = text ?? "";
  if (!source) return "";
  const withPhones = source.replace(
    /(?<!\d)(?:\+7|8|7)[\s\-]?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}(?!\d)/g,
    (raw) => {
      const digits = raw.replace(/\D/g, "");
      const normalized = digits.length === 11 ? digits : digits.length === 10 ? `7${digits}` : "";
      if (normalized.length !== 11) return raw;
      const preferEight = raw.trim().startsWith("8");
      return formatRuPhoneDigits(normalized, preferEight);
    },
  );
  const formatted = withPhones.replace(/(\d{1,3}(?:[ \u00a0]\d{3})+|\d{4,})\s*₽/g, (_, amount: string) => {
    const value = Number(amount.replace(/[ \u00a0]/g, ""));
    if (!Number.isFinite(value)) return `${amount} ₽`;
    return formatMoney(value);
  });
  const trimmed = formatted.trimEnd();
  const closed = trimmed.replace(/(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+$/u, "");
  if (!trimmed || /[.!?…]$/.test(closed)) return formatted;
  return `${trimmed}.`;
}

export function toISODate(date: Date) {
  return date.toISOString();
}

// Legacy club city values are hidden in the public UI.
export function publicCity(city?: string | null): string {
  const value = city?.trim() ?? "";
  if (!value) return "";
  return ["Пушкин", "Санкт-Петербург", "Pushkin"].includes(value) ? "" : value;
}

/** Hide synthetic / placeholder phones from public and cabinet surfaces. */
export function publicPhone(phone?: string | null): string {
  const value = phone?.trim() ?? "";
  if (!value) return "";
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10) return "";
  if (digits.startsWith("7999") || digits.startsWith("7000")) return "";
  if (/000[- ]?00|111[- ]?11|999[- ]?\d{2}/i.test(value)) return "";
  if (/^(\d)\1+$/.test(digits)) return "";
  return value;
}
