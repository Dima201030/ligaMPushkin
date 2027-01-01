import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminSwitchesDesk } from "@/components/organizer/AdminSwitchesDesk";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { fetchAdminSwitches } from "@/lib/api/admin-switches";
import { requireOrganizerSession } from "@/lib/organizer-access";

export const metadata: Metadata = { title: "Выключатели" };
export const dynamic = "force-dynamic";

export default async function OrganizerSwitchesPage() {
  const session = await requireOrganizerSession();
  if (!session.canEditCapabilities) {
    redirect("/organizer");
  }
  const data = await fetchAdminSwitches();
  return (
    <>
      <OrganizerHeader
        eyebrow="Только владелец"
        title="Выключатели"
        description="Вкладки кабинета и отдельные записи можно выключить, не удаляя турниры, игроков, матчи и новости."
      />
      <AdminSwitchesDesk tabs={data.tabs} disabled={data.disabled} />
    </>
  );
}
