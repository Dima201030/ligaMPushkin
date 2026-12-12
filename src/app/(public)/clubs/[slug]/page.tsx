import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { SurfaceBadge } from "@/components/ui/Badges";
import { Breadcrumbs, PageHeader } from "@/components/ui/Section";
import { fetchPublicClubCourts } from "@/lib/api/club-courts";
import { fetchClubBySlug } from "@/lib/api/clubs";
import { isPlatformClubSlug, normalizeClubSlug } from "@/lib/club/tenant";
import { CLUB, SURFACE_LABEL } from "@/lib/domain";
import { publicCity } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: raw } = await params;
  const slug = normalizeClubSlug(raw);
  if (!slug || isPlatformClubSlug(slug)) return { title: "Клуб не найден" };
  const club = await fetchClubBySlug(slug, { absolute: true }).catch(() => null);
  if (!club) return { title: "Клуб не найден" };
  return {
    title: club.name,
    description: `${club.name} на ${CLUB.productName}: корты и турниры организатора.`,
  };
}

export default async function PublicClubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: raw } = await params;
  const slug = normalizeClubSlug(raw);
  if (!slug || isPlatformClubSlug(slug)) notFound();

  const club = await fetchClubBySlug(slug, { absolute: true }).catch(() => null);
  if (!club) notFound();

  const courts = await fetchPublicClubCourts(slug, { absolute: true }).catch(() => []);
  const city = publicCity(club.city);

  return (
    <>
      <PageHeader
        eyebrow="Клуб"
        title={club.name}
        description={
          city
            ? `Организатор турниров в городе ${city}. Корты и покрытия клуба на платформе ${CLUB.productName}.`
            : `Организатор турниров на платформе ${CLUB.productName}.`
        }
        actions={
          <Link href="/tournaments" className="btn btn-on-dark">
            Турниры
          </Link>
        }
      >
        {city ? (
          <p className="mt-6 inline-flex items-center gap-2 border-t border-white/15 pt-5 text-sm text-white/60">
            <MapPin className="size-3.5" aria-hidden="true" />
            {city}
          </p>
        ) : null}
      </PageHeader>

      <div className="page-shell section space-y-10">
        <Breadcrumbs
          items={[
            { label: "Клубы", href: "/clubs" },
            { label: club.name },
          ]}
        />

        <section>
          <h2 className="display text-[1.65rem] text-ink">Корты</h2>
          <p className="mt-2 max-w-[54ch] text-sm text-ink-muted">
            Покрытия могут отличаться у разных кортов одного клуба.
          </p>

          {courts.length === 0 ? (
            <p className="mt-6 border-y border-line py-10 text-sm text-ink-muted">
              Корты пока не указаны.
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-line border-y border-line">
              {courts.map((court) => (
                <li
                  key={court.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4"
                >
                  <p className="text-[0.95rem] font-medium text-ink">{court.name}</p>
                  <div className="flex items-center gap-2">
                    <SurfaceBadge surface={court.surface} />
                    <span className="sr-only">{SURFACE_LABEL[court.surface]}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p>
          <Link
            href="/clubs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Все клубы
          </Link>
        </p>
      </div>
    </>
  );
}
