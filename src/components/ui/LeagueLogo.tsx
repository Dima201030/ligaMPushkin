import Link from "next/link";
import { CLUB } from "@/lib/domain";
import { cn } from "@/lib/utils";

export function LeagueBallMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="24" cy="24" r="22" fill="var(--color-sky)" />
      <circle cx="17.5" cy="15.5" r="12" fill="#f4ffd0" opacity="0.28" />
      <path
        d="M6.8 17.8C15.1 20.5 19.8 28.2 18.8 44.4"
        fill="none"
        stroke="#0b1008"
        strokeOpacity="0.42"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M41.2 17.8C32.9 20.5 28.2 28.2 29.2 44.4"
        fill="none"
        stroke="#0b1008"
        strokeOpacity="0.42"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LeagueBrand({
  variant = "light",
  compact = false,
  center = false,
  className,
}: {
  variant?: "light" | "dark";
  compact?: boolean;
  center?: boolean;
  className?: string;
}) {
  const light = variant === "light";
  return (
    <Link
      href="/"
      className={cn(
        "group inline-flex items-center gap-3 leading-none",
        center && "flex-col justify-center text-center",
        className,
      )}
      aria-label={`${CLUB.productName} — на главную`}
    >
      <LeagueBallMark
        className={cn(
          "transition-transform duration-500 ease-out group-hover:-rotate-12 group-hover:scale-105",
          center ? "size-11" : "size-9",
        )}
      />
      <span className={cn("flex flex-col", center && "items-center gap-1")}>
        <span
          className={cn(
            "display tracking-[-0.025em] transition-opacity group-hover:opacity-75",
            light ? "text-white" : "text-ink",
            center ? "text-[1.75rem] leading-[0.9]" : "text-[1.35rem] leading-none",
          )}
        >
          {CLUB.productName}
        </span>
        {!compact && (
          <span
            className={cn(
              "max-w-[18ch] text-[0.52rem] font-medium uppercase leading-snug tracking-[0.12em]",
              light ? "text-white/55" : "text-ink-muted",
            )}
          >
            {CLUB.fullName}
          </span>
        )}
      </span>
    </Link>
  );
}
