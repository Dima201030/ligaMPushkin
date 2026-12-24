import type { Metadata } from "next";
import Link from "next/link";
import { getBracketSources } from "@/lib/data";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { BracketStudio } from "@/components/organizer/BracketStudio";
import { requireCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = {
  title: "Генератор сеток",
};

export default async function OrganizerBracketPage({
  searchParams,
}: {
  searchParams: Promise<{ tournament?: string }>;
}) {
  await requireCapabilitySession("brackets");
  const [{ tournament }, sources] = await Promise.all([searchParams, getBracketSources()]);

  return (
    <>
      <OrganizerHeader
        eyebrow="Жеребьёвка и сетки"
        title="Генератор сеток"
        description="Личные турниры: олимпийка, круг, группы с плей-офф и двойное выбывание. Командные: встречи команд и назначение пар мини-матчей."
        actions={
          <>
            <Link href="/rules" className="abtn">
              Справочник
            </Link>
            <Link href="/organizer/tournaments/new" className="abtn abtn--primary">
              Новый турнир
            </Link>
          </>
        }
      />
      <div className="adm-legacy">
        <BracketStudio sources={sources} initialTournamentId={tournament} />
      </div>
    </>
  );
}
