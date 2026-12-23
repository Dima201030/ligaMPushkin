import type { Metadata } from "next";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { IdentityMergePanel } from "@/components/organizer/IdentityMergePanel";
import { requireCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = { title: "Слияние аккаунтов" };

export default async function OrganizerIdentityPage() {
  await requireCapabilitySession("identity");
  return (
    <>
      <OrganizerHeader
        eyebrow="Унификация OTLA"
        title="Слияние аккаунтов"
        description="Связь legacy Firebase UID с аккаунтом Postgres только по email. Конфликты ФИО разбираются вручную; телефон — подсказка без автосвязи."
      />
      <div className="px-4 py-7 md:px-8 lg:px-10">
        <IdentityMergePanel />
      </div>
    </>
  );
}
