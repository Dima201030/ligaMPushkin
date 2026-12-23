import type { Metadata } from "next";
import { InviteMemberForm, MembersTable } from "@/components/organizer/ClubMembersPanel";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { fetchClubMembers } from "@/lib/api/club-members";
import { CLUB } from "@/lib/domain";
import { requireCapabilitySession, resolveOrganizerAdminClubs } from "@/lib/organizer-access";
import { hasWipeAccess } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Участники",
  description: `Участники клуба и роли на платформе ${CLUB.productName}.`,
};

export default async function OrganizerMembersPage({
  searchParams,
}: {
  searchParams: Promise<{ club?: string }>;
}) {
  const session = await requireCapabilitySession("club_members");
  const params = await searchParams;
  const { clubSlug, clubs } = await resolveOrganizerAdminClubs(session, params.club);
  const clubName = clubs.find((item) => item.slug === clubSlug)?.name;
  const members = clubSlug
    ? await fetchClubMembers({ clubSlug }).catch(() => [])
    : [];

  return (
    <>
      <OrganizerHeader
        eyebrow={CLUB.productName}
        title="Участники клуба"
        description={
          clubName
            ? `Клуб «${clubName}». Права человека задаются тумблерами в карточке игрока.`
            : "Членство в клубе. Права задаются тумблерами, а не ролью."
        }
      />

      <div className="space-y-10 px-4 py-7 md:px-8 lg:px-10">
        <InviteMemberForm clubSlug={clubSlug} />
        <MembersTable members={members} clubSlug={clubSlug} canEraseAccounts={hasWipeAccess(session)} />
      </div>
    </>
  );
}
