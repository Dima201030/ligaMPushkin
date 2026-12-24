import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClubCourtsPanel } from "@/components/organizer/ClubCourtsPanel";
import { ClubSettingsForm } from "@/components/organizer/ClubSettingsForm";
import { InviteMemberForm, MembersTable } from "@/components/organizer/ClubMembersPanel";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { fetchClubMembers } from "@/lib/api/club-members";
import { fetchOrganizerCourts } from "@/lib/api/club-courts";
import { fetchClubBySlug, fetchOrganizerClub } from "@/lib/api/clubs";
import { hasCapability, hasWipeAccess } from "@/lib/api/auth";
import { requireAnyCapabilitySession } from "@/lib/organizer-access";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Клуб · ${slug}` };
}

export default async function OrganizerClubDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await requireAnyCapabilitySession(["club_settings", "club_members", "create_club"]);
  const { slug } = await params;
  const clubSlug = decodeURIComponent(slug);
  const publicClub = await fetchClubBySlug(clubSlug).catch(() => null);
  if (!publicClub) notFound();

  const canSettings = hasCapability(session, "club_settings");
  const canMembers = hasCapability(session, "club_members");

  let club = null as Awaited<ReturnType<typeof fetchOrganizerClub>> | null;
  let courts: Awaited<ReturnType<typeof fetchOrganizerCourts>> = [];
  let members: Awaited<ReturnType<typeof fetchClubMembers>> = [];
  let settingsError: string | null = null;

  if (canSettings) {
    try {
      club = await fetchOrganizerClub({ clubSlug });
      courts = await fetchOrganizerCourts({ clubSlug }).catch(() => []);
    } catch (error) {
      settingsError = error instanceof Error ? error.message : "Не удалось загрузить клуб";
    }
  }
  if (canMembers) {
    members = await fetchClubMembers({ clubSlug }).catch(() => []);
  }

  return (
    <>
      <OrganizerHeader
        eyebrow={publicClub.city || clubSlug}
        title={publicClub.name}
        description="Настройки, корты и участники этого клуба. Отдельных пунктов «Настройки» и «Участники» в меню нет."
        actions={
          <Link href="/organizer/clubs" className="abtn">
            Все клубы
          </Link>
        }
      />

      <div className="set-layout">
        <nav className="set-nav" aria-label="Разделы клуба">
          {canSettings ? <a href="#profile">01 · Паспорт</a> : null}
          {canSettings ? <a href="#courts">02 · Корты</a> : null}
          {canMembers ? <a href="#members">03 · Участники</a> : null}
        </nav>
        <div className="set-form adm-legacy org-stack">
          {canSettings ? (
            club ? (
              <>
                <section className="set-sec" id="profile">
                  <div className="set-sec-head">
                    <span className="set-num">01</span>
                    <div>
                      <h2>Паспорт клуба</h2>
                      <p>Имя, город и контакты берутся из данных клуба.</p>
                    </div>
                  </div>
                  <div className="set-body">
                    <ClubSettingsForm club={club} />
                  </div>
                </section>
                <section className="set-sec" id="courts">
                  <div className="set-sec-head">
                    <span className="set-num">02</span>
                    <div>
                      <h2>Корты</h2>
                      <p>Площадки этого клуба для расписания турниров.</p>
                    </div>
                  </div>
                  <div className="set-body">
                    <ClubCourtsPanel clubSlug={clubSlug} courts={courts} />
                  </div>
                </section>
              </>
            ) : (
              <Panel title="Настройки недоступны" description={settingsError ?? "Нет данных клуба."}>
                <p className="org-empty">Не удалось открыть настройки этого клуба.</p>
              </Panel>
            )
          ) : null}

          {canMembers ? (
            <section className="set-sec" id="members">
              <div className="set-sec-head">
                <span className="set-num">03</span>
                <div>
                  <h2>Участники</h2>
                  <p>Приглашения и состав клуба.</p>
                </div>
              </div>
              <div className="set-body">
                <InviteMemberForm clubSlug={clubSlug} />
                <MembersTable members={members} clubSlug={clubSlug} canEraseAccounts={hasWipeAccess(session)} />
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
