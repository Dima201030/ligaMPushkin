import { LeagueBrand } from "@/components/ui/LeagueLogo";

/** Shared brand lockup on dark chrome. */
export function Logo({
  variant = "dark",
  compact = false,
  className,
}: {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  return <LeagueBrand variant={variant} compact={compact} className={className} />;
}
