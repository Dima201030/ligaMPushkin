import { userMediaSrc } from "@/lib/media";
import { cn } from "@/lib/utils";
import { PhotoPlaceholder } from "@/components/ui/PhotoPlaceholder";

/** Shows an organizer-uploaded photo, or a designed placeholder with no stock image. */
export function UserPhoto({
  src,
  label,
  className,
}: {
  src?: string | null;
  label: string;
  className?: string;
}) {
  const photo = userMediaSrc(src);
  if (!photo) {
    return <PhotoPlaceholder label={label} className={className} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo} alt="" className={cn("user-photo", className)} />
  );
}
