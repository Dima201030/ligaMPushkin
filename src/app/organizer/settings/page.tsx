import type { Metadata } from "next";
import Link from "next/link";
import { ClubCourtsPanel } from "@/components/organizer/ClubCourtsPanel";
import { ClubSettingsForm } from "@/components/organizer/ClubSettingsForm";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { fetchOrganizerCourts } from "@/lib/api/club-courts";
import { fetchOrganizerClub } from "@/lib/api/clubs";
import { CLUB } from "@/lib/domain";
import { requireCapabilitySession, resolveOrganizerAdminClubs } from "@/lib/organizer-access";

export const metadata: Metadata = {
  title: "Настройки клуба",
  description: `Редактирование клуба на платформе ${CLUB.productName}.`,
};

export default async function OrganizerSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ club?: string }>;
}) {
  const session = await requireCapabilitySession("club_settings");
  const params = await searchParams;
  const { clubSlug, clubs } = await resolveOrganizerAdminClubs(session, params.club);

  let club = null as Awaited<ReturnType<typeof fetchOrganizerClub>> | null;
  let courts: Awaited<ReturnType<typeof fetchOrganizerCourts>> = [];
  let loadError: string | null = null;
  if (!clubSlug) {
    loadError = "Нет клуба для настройки";
  } else {
    try {
      club = await fetchOrganizerClub({ clubSlug });
      courts = await fetchOrganizerCourts({ clubSlug }).catch(() => []);
    } catch (error) {
      loadError = error instanceof Error ? error.message : "Не удалось загрузить клуб";
    }
  }

  const clubName = clubs.find((item) => item.slug === clubSlug)?.name;

  return (
    <>
      <OrganizerHeader
        eyebrow={CLUB.productName}
        title="Настройки клуба"
        description={
          clubName
            ? `Клуб «${clubName}»: имя, город, корты и безопасные settings.`
            : "Имя, город, корты и безопасные settings клуба."
        }
        actions={
          <Link
            href={clubSlug ? `/organizer/members?club=${encodeURIComponent(clubSlug)}` : "/organizer/members"}
            className="btn btn-secondary btn-sm"
          >
            Участники
          </Link>
        }
      />

      <div className="space-y-10 px-4 py-7 md:px-8 lg:px-10">
        {club && clubSlug ? (
          <>
            <ClubSettingsForm club={club} />
            <ClubCourtsPanel clubSlug={clubSlug} courts={courts} />
          </>
        ) : (
          <Panel title="Клуб недоступен" description={loadError ?? "Нет данных клуба."}>
            <p className="py-4 text-sm text-ink-muted">
              Нужна роль организатора или владельца этого клуба.
            </p>
          </Panel>
        )}
      </div>
    </>
  );
}
