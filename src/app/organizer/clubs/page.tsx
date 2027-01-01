import type { Metadata } from "next";
import Link from "next/link";
import { CreateClubForm } from "@/components/organizer/CreateClubForm";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { OwnerElementSwitch } from "@/components/organizer/OwnerElementSwitch";
import { Switchable } from "@/components/organizer/Switchable";
import { fetchClubs, fetchMyClubs } from "@/lib/api/clubs";
import { hasCapability } from "@/lib/api/auth";
import { CLUB } from "@/lib/domain";
import { requireAnyCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = {
  title: "Клубы",
  description: `Клубы платформы ${CLUB.productName}. Настройки открываются внутри клуба.`,
};

export default async function OrganizerClubsPage() {
  const session = await requireAnyCapabilitySession(["club_settings", "club_members", "create_club"]);
  const memberships = await fetchMyClubs().catch(() => []);
  const catalog =
    hasCapability(session, "any_club") || hasCapability(session, "create_club")
      ? await fetchClubs().catch(() => [])
      : [];

  const clubs = new Map<string, { id: string; slug: string; name: string; city?: string }>();
  for (const item of memberships) {
    clubs.set(item.slug, { id: item.clubId, slug: item.slug, name: item.name });
  }
  for (const item of catalog) {
    clubs.set(item.slug, { id: item.id, slug: item.slug, name: item.name, city: item.city });
  }
  const rows = [...clubs.values()].sort((a, b) => a.name.localeCompare(b.name, "ru"));
  const featured = rows[0];

  return (
    <>
      <OrganizerHeader
        eyebrow={`${CLUB.productName} · клубы платформы`}
        title="Клубы контура"
        description="Настройки, корты и участники открываются внутри клуба. Имена клубов берутся из данных."
        actions={
          <Link href="/clubs" className="abtn">
            Публичный список
          </Link>
        }
      />

      <div className="statline clubs-stats">
        <div className="stat">
          <span className="stat-k">Клубов</span>
          <span className="stat-v">{rows.length}</span>
          <span className="stat-h">доступны в этом кабинете</span>
        </div>
        <div className="stat">
          <span className="stat-k">Города</span>
          <span className="stat-v">{new Set(rows.map((item) => item.city).filter(Boolean)).size || "—"}</span>
          <span className="stat-h">по карточкам клубов</span>
        </div>
      </div>

      {hasCapability(session, "create_club") ? (
        <div className="org-stack" style={{ marginBottom: 18 }}>
          <CreateClubForm />
        </div>
      ) : null}

      <div className="clubs">
        {featured ? (
          <Switchable kind="club" itemKey={featured.id}>
          <article className="club-feat">
            <div className="club-feat-media is-fallback">
              <span className="club-feat-badge">01 · клуб платформы</span>
              <span className="club-feat-cap">{featured.city || "город не указан"}</span>
            </div>
            <div className="club-feat-body">
              <div className="club-feat-top">
                <div>
                  <h2 className="club-feat-name">{featured.name}</h2>
                  <p className="club-feat-addr">{featured.city || featured.slug}</p>
                </div>
              </div>
              <div className="club-next">
                <div className="club-next-t">
                  <span className="k">Управление</span>
                  <b>Настройки, корты и участники</b>
                  <small>Откройте карточку клуба, чтобы править паспорт и состав.</small>
                </div>
                <Link className="abtn abtn--sm abtn--primary" href={`/organizer/clubs/${encodeURIComponent(featured.slug)}`}>
                  Открыть клуб
                </Link>
                <OwnerElementSwitch kind="club" itemKey={featured.id} label={featured.name} />
              </div>
            </div>
          </article>
          </Switchable>
        ) : (
          <p className="org-empty">Пока нет доступных клубов.</p>
        )}

        {rows.length > 1 ? (
          <div className="club-list">
            {rows.slice(1).map((item, index) => (
              <Switchable kind="club" itemKey={item.id} key={item.slug}>
              <div className="owner-row">
              <Link className="club-row" href={`/organizer/clubs/${encodeURIComponent(item.slug)}`}>
                <span className="club-idx">{String(index + 2).padStart(2, "0")}</span>
                <span className="club-main">
                  <b>{item.name}</b>
                  <small>{item.city || item.slug}</small>
                </span>
                <span className="club-arrow">→</span>
              </Link>
              <OwnerElementSwitch kind="club" itemKey={item.id} label={item.name} />
              </div>
              </Switchable>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
