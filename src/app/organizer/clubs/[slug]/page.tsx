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
import { CLUB } from "@/lib/domain";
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
        eyebrow={CLUB.productName}
        title={publicClub.name}
        description="Настройки, корты и участники этого клуба."
        actions={
          <Link href="/organizer/clubs" className="btn btn-secondary btn-sm">
            Все клубы
          </Link>
        }
      />

      <div className="space-y-10 px-4 py-7 md:px-8 lg:px-10">
        {canSettings ? (
          club ? (
            <>
              <ClubSettingsForm club={club} />
              <ClubCourtsPanel clubSlug={clubSlug} courts={courts} />
            </>
          ) : (
            <Panel title="Настройки недоступны" description={settingsError ?? "Нет данных клуба."}>
              <p className="py-4 text-sm text-ink-muted">Не удалось открыть настройки этого клуба.</p>
            </Panel>
          )
        ) : null}

        {canMembers ? (
          <>
            <InviteMemberForm clubSlug={clubSlug} />
            <MembersTable members={members} clubSlug={clubSlug} canEraseAccounts={hasWipeAccess(session)} />
          </>
        ) : null}
      </div>
    </>
  );
}
