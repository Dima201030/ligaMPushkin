import Link from "next/link";
import { CATEGORY_BY_SLUG } from "@/lib/domain";
import type { CategorySlug } from "@/lib/types";
import { initials } from "@/lib/utils";

export function OtlaPerson({
  firstName,
  lastName,
  slug,
  category,
}: {
  firstName: string;
  lastName: string;
  slug?: string;
  category?: CategorySlug | string;
}) {
  const cat = category ? CATEGORY_BY_SLUG[category as CategorySlug] : undefined;
  const name = `${firstName} ${lastName}`.trim();
  const body = (
    <>
      <span className="otla-person-ava" aria-hidden="true">
        {initials(firstName, lastName)}
      </span>
      <span className="otla-person-copy">
        <span className="otla-person-name">{name}</span>
        {cat ? (
          <span className="otla-person-cat">
            <i style={{ background: cat.color }} />
            {cat.name}
          </span>
        ) : null}
      </span>
    </>
  );

  if (slug) {
    return (
      <Link className="otla-person" href={`/players/${slug}`}>
        {body}
      </Link>
    );
  }
  return <span className="otla-person">{body}</span>;
}
