import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminCapabilitiesDesk } from "@/components/organizer/AdminCapabilitiesDesk";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { listOrganizerPlayers } from "@/lib/data";
import { requireOrganizerSession } from "@/lib/organizer-access";

export const metadata: Metadata = { title: "Панель управления администраторами" };

export default async function OrganizerAdminsPage() {
  const session = await requireOrganizerSession();
  if (!session.canEditCapabilities) {
    redirect("/organizer");
  }
  const players = await listOrganizerPlayers();

  return (
    <>
      <OrganizerHeader
        eyebrow="Права платформы"
        title="Панель управления администраторами"
        description="Тумблеры решают, что человек может делать. Менять их может только владелец платформы."
      />
      <div className="px-4 py-7 md:px-8 lg:px-10">
        <AdminCapabilitiesDesk players={players} />
      </div>
    </>
  );
}
