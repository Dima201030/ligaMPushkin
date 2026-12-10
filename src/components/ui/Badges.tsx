import {
  CATEGORY_BY_SLUG,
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
}: {
  category: CategorySlug;
  className?: string;
  withName?: boolean;
  /** Dark surfaces need a lighter accent to stay readable. */
  tone?: "light" | "dark";
}) {
  const item = CATEGORY_BY_SLUG[category];
  const accent =
    tone === "dark" ? `color-mix(in srgb, ${item.color} 45%, white)` : item.textColor ?? item.color;
  return (
    <span
      className={cn("badge border", className)}
      style={{
        color: accent,
        backgroundColor: tone === "dark" ? `${item.color}26` : `${item.color}14`,
        borderColor: tone === "dark" ? `color-mix(in srgb, ${item.color} 55%, white)` : `${item.color}40`,
      }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: item.color }} aria-hidden="true" />
      {withName ? item.name : item.shortName}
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
}: {
  category: CategorySlug | string;
  className?: string;
  short?: boolean;
  dot?: boolean;
  tone?: "light" | "dark";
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
      {short ? item.shortName : item.name}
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

export function StatusPill({
  status,
  className,
  dot = true,
}: {
  status: TournamentStatus;
  className?: string;
  dot?: boolean;
}) {
  const item = STATUS_BY_VALUE[status];
  return (
    <span
      className={cn(
        "badge",
        STATUS_TONE[item.tone],
        status === "registration_open" && "badge-breathe",
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {item.label}
    </span>
  );
}

export function MatchStatusPill({ status, className }: { status: MatchStatus; className?: string }) {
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
