import type { Metadata } from "next";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { PageHeader } from "@/components/ui/Section";
import { fetchClubs } from "@/lib/api/clubs";
import { clubCoverSrc } from "@/lib/club/cover";
import { CLUB } from "@/lib/domain";

export const metadata: Metadata = {
  title: "Клубы",
  description: `Организаторы турниров на платформе ${CLUB.productName}: клубы, академии и сообщества.`,
};

export default async function ClubsPage() {
  const clubs = await fetchClubs({ absolute: true }).catch(() => []);

  return (
    <>
      <PageHeader
        eyebrow={CLUB.productName}
        title="Клубы"
        description="Организаторы взрослых любительских турниров на платформе. Откройте клуб, чтобы увидеть корты и перейти к турнирам."
      >
        <div className="mt-8 border-t border-white/15 pt-5 text-xs text-white/55">
          <span className="font-bold text-white">{clubs.length}</span>{" "}
          {clubs.length === 1 ? "клуб" : clubs.length > 1 && clubs.length < 5 ? "клуба" : "клубов"} в каталоге
        </div>
      </PageHeader>

      <div className="page-shell section">
        {clubs.length === 0 ? (
          <p className="border-y border-line py-16 text-center text-sm text-ink-muted">
            Клубов пока нет.
          </p>
        ) : (
          <ul className="league-clubs league-clubs-page">
            {clubs.map((club, index) => (
              <li key={club.id}>
                <Link href={`/clubs/${encodeURIComponent(club.slug)}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={clubCoverSrc(club.slug, index)} alt="" />
                  <span className="league-club-name">{club.name}</span>
                  {club.city ? (
                    <span className="league-club-city">
                      <MapPin className="size-3" aria-hidden="true" />
                      {club.city}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 text-xs leading-relaxed text-ink-muted">
          Хотите проводить турниры на {CLUB.productName}?{" "}
          <Link href="/about" className="font-semibold text-accent hover:underline">
            Организаторам
          </Link>
          .
        </p>
      </div>
    </>
  );
}
