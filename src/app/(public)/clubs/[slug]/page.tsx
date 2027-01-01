import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchPublicClubCourts } from "@/lib/api/club-courts";
import { fetchClubBySlug } from "@/lib/api/clubs";
import { isPlatformClubSlug, normalizeClubSlug } from "@/lib/club/tenant";
import { CLUB, SURFACE_LABEL } from "@/lib/domain";
import { formatClubName, publicCity } from "@/lib/utils";
import { ArrowIcon } from "@/components/otla/icons";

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
    title: formatClubName(club.name),
    description: `${formatClubName(club.name)} на ${CLUB.productName}: корты и турниры организатора.`,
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
    <div data-switch={`club:${club.id}`}>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">КЛУБ</span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>{formatClubName(club.name)}</h1>
          <div className="hero-aside" data-reveal data-delay="1">
            <p>
              {city
                ? `Организатор турниров в городе ${city}.`
                : `Организатор турниров на платформе ${CLUB.productName}.`}
            </p>
            <Link className="link-line" href="/tournaments">Турниры <ArrowIcon /></Link>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <div className="sec-num">Корты</div>
          {courts.length === 0 ? (
            <p className="otla-empty">Корты пока не указаны.</p>
          ) : (
            <div className="achieve-list">
              {courts.map((court) => (
                <div className="achieve-row" key={court.id} data-switch={`court:${court.id}`}>
                  <span className="year">{SURFACE_LABEL[court.surface]}</span>
                  <h3>{court.name}</h3>
                </div>
              ))}
            </div>
          )}
          <p style={{ marginTop: 28 }}>
            <Link className="link-line" href="/clubs">Все клубы <ArrowIcon /></Link>
          </p>
        </div>
      </section>
    </div>
  );
}
