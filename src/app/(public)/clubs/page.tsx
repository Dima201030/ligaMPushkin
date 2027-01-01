import type { Metadata } from "next";
import Link from "next/link";
import { fetchClubs } from "@/lib/api/clubs";
import { CLUB } from "@/lib/domain";
import { formatClubName, plural, publicCity } from "@/lib/utils";
import { mockPhoto } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";

export const metadata: Metadata = {
  title: "Клубы",
  description: `Организаторы турниров на платформе ${CLUB.productName}.`,
};

export default async function ClubsPage() {
  const clubs = await fetchClubs({ absolute: true }).catch(() => []);

  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">КЛУБ</span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>Клубы <em>лиги</em></h1>
          <div className="hero-aside" data-reveal data-delay="1">
            <p>Организаторы взрослых любительских турниров лиги.</p>
            <div className="facts"><span><b>{clubs.length}</b> {plural(clubs.length, "клуб", "клуба", "клубов")}</span></div>
          </div>
        </div>
      </section>
      <section className="sec about-clubs">
        <div className="wrap">
          <div className="club-cards">
            {clubs.map((club, index) => (
              <Link
                key={club.id}
                className={`club-tile ${index % 3 === 0 ? "club-tile--wide" : "club-tile--q"} club-tile--tall`}
                href={`/clubs/${club.slug}`}
                data-reveal
                data-switch={`club:${club.id}`}
              >
                <OtlaImg src={mockPhoto(index)} alt="" />
                <span className="idx">{String(index + 1).padStart(2, "0")}</span>
                <h3>{formatClubName(club.name)}</h3>
                <p>{publicCity(club.city) || "Площадка лиги"}</p>
              </Link>
            ))}
          </div>
          {clubs.length === 0 ? <p className="otla-empty">Клубов пока нет.</p> : null}
        </div>
      </section>
    </>
  );
}
