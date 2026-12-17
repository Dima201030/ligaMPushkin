import type { Metadata } from "next";
import { InviteMemberForm, MembersTable } from "@/components/organizer/ClubMembersPanel";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { fetchClubMembers } from "@/lib/api/club-members";
import { CLUB } from "@/lib/domain";
import { requirePeopleAdminSession, resolveOrganizerAdminClubs } from "@/lib/organizer-access";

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
  const session = await requirePeopleAdminSession();
  const params = await searchParams;
  const { clubSlug, clubs, isClubOwner } = await resolveOrganizerAdminClubs(session, params.club);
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
            ? `Клуб «${clubName}». Удаление с обезличиванием — только супер-админ.`
            : "Управление членством и ролями. Wipe аккаунта — только супер-админ."
        }
      />

      <div className="space-y-10 px-4 py-7 md:px-8 lg:px-10">
        <InviteMemberForm clubSlug={clubSlug} canAssignOwner={isClubOwner} />
        <MembersTable members={members} clubSlug={clubSlug} canEraseAccounts={session.user.role === "superadmin"} canAssignOwner={isClubOwner} />
      </div>
    </>
  );
}
