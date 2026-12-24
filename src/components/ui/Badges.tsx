import {
  CATEGORY_BY_SLUG,
  publicCategoryName,
  hideFinishedTournamentOpenPlaque,
  MATCH_STATUS_LABEL,
  STATUS_BY_VALUE,
  SURFACE_LABEL,
  TYPE_BY_VALUE,
} from "@/lib/domain";
import type { CategorySlug, MatchStatus, Surface, TournamentStatus, TournamentType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CategoryBadge({
  category,
  className,
  withName = true,
  tone = "light",
  publicNames = false,
}: {
  category: CategorySlug;
  className?: string;
  withName?: boolean;
  /** Dark surfaces need a lighter accent to stay readable. */
  tone?: "light" | "dark";
  /** Public site uses the numbered category labels; the organizer cabinet keeps English. */
  publicNames?: boolean;
}) {
  const item = CATEGORY_BY_SLUG[category];
  const accent =
    tone === "dark" ? `color-mix(in srgb, ${item.color} 45%, white)` : item.textColor ?? item.color;
  return (
    <span
      className={cn("badge border", className)}
      style={{
        color: accent,
        backgroundColor: tone === "dark" ? `${item.color}26` : `${item.color}1f`,
        borderColor: tone === "dark" ? `color-mix(in srgb, ${item.color} 55%, white)` : `${item.color}4d`,
      }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
      {withName ? (publicNames ? publicCategoryName(item.slug) : item.name) : item.shortName}
    </span>
  );
}

/**
 * Inline category mention. Unlike the badge it inherits the surrounding text
 * size and casing, so it can replace plain names inside sentences.
 */
export function CategoryText({
  category,
  className,
  short = false,
  dot = false,
  tone = "light",
  publicNames = false,
}: {
  category: CategorySlug | string;
  className?: string;
  short?: boolean;
  dot?: boolean;
  tone?: "light" | "dark";
  publicNames?: boolean;
}) {
  const item = CATEGORY_BY_SLUG[category as CategorySlug];
  if (!item) return <span className={className}>{category}</span>;
  const color =
    tone === "dark" ? `color-mix(in srgb, ${item.color} 45%, white)` : item.textColor ?? item.color;
  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)} style={{ color }}>
      {dot && (
        <span
          className="size-1.5 shrink-0 self-center rounded-full"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
      )}
      {short ? item.shortName : publicNames ? publicCategoryName(item.slug) : item.name}
    </span>
  );
}

const STATUS_TONE = {
  neutral: "badge-neutral",
  blue: "badge-blue",
  positive: "badge-positive",
  negative: "badge-negative",
  warning: "badge-warning",
} as const;

/** Readable semantic accents for dark heroes. */
const DARK_STATUS_TONE = {
  neutral: { color: "#e2e4d6", background: "rgba(255,255,255,.08)", border: "rgba(255,255,255,.32)" },
  blue: { color: "#a8c4e2", background: "rgba(47,95,146,.28)", border: "rgba(168,196,226,.48)" },
  positive: { color: "#b9d6ae", background: "rgba(61,107,58,.3)", border: "rgba(185,214,174,.5)" },
  negative: { color: "#e3a08e", background: "rgba(162,58,34,.32)", border: "rgba(227,160,142,.5)" },
  warning: { color: "#d8bd83", background: "rgba(125,90,16,.3)", border: "rgba(216,189,131,.5)" },
} as const;

export function StatusPill({
  status,
  className,
  dot = true,
  tone = "light",
}: {
  status: TournamentStatus;
  className?: string;
  dot?: boolean;
  tone?: "light" | "dark";
}) {
  const item = STATUS_BY_VALUE[status];
  const dark = tone === "dark" ? DARK_STATUS_TONE[item.tone] : null;
  return (
    <span
      className={cn(
        "badge max-w-full",
        dark ? "border" : STATUS_TONE[item.tone],
        status === "registration_open" && "badge-breathe",
        className,
      )}
      style={dark ?? undefined}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {item.label}
    </span>
  );
}

export function MatchStatusPill({
  status,
  tournamentStatus,
  className,
}: {
  status: MatchStatus;
  tournamentStatus?: string | null;
  className?: string;
}) {
  if (hideFinishedTournamentOpenPlaque(status, tournamentStatus)) return null;
  const tone =
    status === "live"
      ? "badge-negative"
      : status === "completed" || status === "walkover"
        ? "badge-positive"
        : status === "cancelled" || status === "bye"
          ? "badge-neutral"
          : "badge-blue";
  return (
    <span className={cn("badge", tone, className)}>
      {status === "live" && <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden="true" />}
      {MATCH_STATUS_LABEL[status]}
    </span>
  );
}

export function SurfaceBadge({ surface, className }: { surface: Surface; className?: string }) {
  return <span className={cn("badge badge-outline", className)}>{SURFACE_LABEL[surface]}</span>;
}

export function TypeBadge({ type, className }: { type: TournamentType; className?: string }) {
  const item = TYPE_BY_VALUE[type];
  return <span className={cn("badge badge-neutral", className)}>{item.label}</span>;
}
