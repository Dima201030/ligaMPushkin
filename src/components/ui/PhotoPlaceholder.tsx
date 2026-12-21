import { cn } from "@/lib/utils";

/** Designed empty well. No photo, no text, no logo. */
export function PhotoPlaceholder({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("photo-placeholder", className)} role="img" aria-label={label}>
      <span className="photo-placeholder-court" aria-hidden="true" />
      <span className="photo-placeholder-ball" aria-hidden="true" />
    </div>
  );
}
