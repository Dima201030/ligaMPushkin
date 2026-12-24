import type { Metadata } from "next";
import { CLUB_VENUES } from "@/lib/data";
import { fetchClubs, fetchMyClubs } from "@/lib/api/clubs";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { TournamentWizard } from "@/components/organizer/TournamentWizard";
import { requireCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = {
  title: "Новый турнир",
};

export default async function NewTournamentPage() {
  const session = await requireCapabilitySession("tournaments");
  const [catalog, memberships] = await Promise.all([
    fetchClubs().catch(() => []),
    fetchMyClubs().catch(() => []),
  ]);
  const ownedClubs = memberships
    .filter((item) => item.role === "owner")
    .map((item) => ({
      id: item.clubId,
      slug: item.slug,
      name: item.name,
    }));
  const clubs =
    catalog.length > 0
      ? catalog.map((item) => ({ id: item.id, slug: item.slug, name: item.name }))
      : ownedClubs;

  return (
    <>
      <OrganizerHeader
        eyebrow="Турниры · создание"
        title="Новый турнир"
        description="Клуб выбирается на карточке турнира. Глобальный «текущий клуб» не нужен — владельцы видят свой клуб по умолчанию, организаторы выбирают клуб при публикации."
      />
      <section className="newt">
        <div>
          <div className="ahead-eyebrow">Мастер</div>
          <h2>Четыре шага до карточки</h2>
          <p>Основное, формат, заявки и публикация. Сетка и счёт остаются в существующих разделах.</p>
        </div>
        <ol className="newt-steps">
          <li>
            <b>01</b>
            <span>Основное</span>
          </li>
          <li>
            <b>02</b>
            <span>Формат</span>
          </li>
          <li>
            <b>03</b>
            <span>Заявки</span>
          </li>
          <li>
            <b>04</b>
            <span>Публикация</span>
          </li>
        </ol>
      </section>
      <div className="adm-legacy">
        <TournamentWizard
          venues={CLUB_VENUES}
          clubs={clubs}
          ownedClubs={ownedClubs}
          currentUser={{
            id: session.user.id,
            firstName: session.user.firstName,
            lastName: session.user.lastName,
          }}
        />
      </div>
    </>
  );
}
