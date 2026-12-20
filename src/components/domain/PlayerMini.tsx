import Link from "next/link";
import type { CategorySlug } from "@/lib/types";
import { cn, formatRating } from "@/lib/utils";
import { Avatar } from "@/components/ui/Avatar";
import { CategoryBadge } from "@/components/ui/Badges";

export type PlayerMiniData = {
  id: string;
  firstName: string;
  lastName: string;
  slug?: string;
  category?: CategorySlug | string;
  rating?: number;
  avatarUrl?: string | null;
};

/**
 * Compact player chip used for both primary registrant and doubles partner.
 * Matches the organizer table player cell: avatar, name, category.
 */
export function PlayerMini({
  player,
  className,
  showRating = false,
  size = "sm",
}: {
  player: PlayerMiniData;
  className?: string;
  showRating?: boolean;
  size?: "sm" | "md";
}) {
  const slug = player.slug?.trim() || player.id;
  const category = player.category as CategorySlug | undefined;
  const name = (
    <span className="min-w-0">
      <span
        className={cn(
          "block truncate font-medium text-ink transition-opacity group-hover:opacity-60",
          size === "sm" ? "text-[0.78rem]" : "text-sm",
        )}
      >
        {player.firstName} {player.lastName}
      </span>
      {(category || (showRating && player.rating != null)) && (
        <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
          {category ? <CategoryBadge category={category} withName={false} /> : null}
          {showRating && player.rating != null ? (
            <span className="text-[0.6rem] tabular-nums text-ink-faint">{formatRating(player.rating)}</span>
          ) : null}
        </span>
      )}
    </span>
  );

  return (
    <Link
      href={`/players/${slug}`}
      className={cn("group flex min-w-0 items-center gap-2.5", className)}
    >
      <Avatar
        firstName={player.firstName}
        lastName={player.lastName}
        src={player.avatarUrl}
        size={size}
      />
      {name}
    </Link>
  );
}

export function PlayerMiniPair({
  player,
  partner,
  lookingForPartner,
  className,
  showRating = false,
}: {
  player: PlayerMiniData;
  partner?: PlayerMiniData | null;
  lookingForPartner?: boolean;
  className?: string;
  showRating?: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <PlayerMini player={player} showRating={showRating} />
      {partner ? (
        <>
          <span className="text-[0.7rem] font-normal text-ink-faint" aria-hidden="true">
            /
          </span>
          <PlayerMini player={partner} showRating={showRating} />
        </>
      ) : lookingForPartner ? (
        <span className="text-[0.7rem] text-warning">ищу партнёра</span>
      ) : null}
    </div>
  );
}
