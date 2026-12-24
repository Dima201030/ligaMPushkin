import type { Metadata } from "next";
import Link from "next/link";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { AccountApprovals } from "@/components/organizer/AccountApprovals";
import { requireCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = { title: "Заявки игроков" };

export default async function OrganizerApplicationsPage() {
  await requireCapabilitySession("applications");
  return (
    <>
      <OrganizerHeader
        eyebrow="Входящие · заявки на платформу"
        title="Заявки игроков"
        description="Игрок регистрируется сам. Здесь проверяют имя, фамилию и стартовую категорию. Только после подтверждения аккаунт может войти в кабинет."
        actions={
          <Link href="/organizer/players" className="abtn">
            Все игроки
          </Link>
        }
      />
      <AccountApprovals />
    </>
  );
}
