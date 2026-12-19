import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { getOrganizerLiveDesk } from "@/lib/data";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { LiveTournamentDesk } from "@/components/organizer/LiveTournamentDesk";
import { StatusPill } from "@/components/ui/Badges";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await getOrganizerLiveDesk(id);
  return { title: data ? `Проведение · ${data.tournament.title}` : "Проведение турнира" };
}

export default async function OrganizerTournamentLivePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getOrganizerLiveDesk(id);
  if (!data) notFound();

  const { tournament, matches, confirmed, bracket } = data;

  return (
    <>
      <OrganizerHeader
        eyebrow="Турнир · проведение"
        title={tournament.title}
        description="Рабочая сетка на время турнира: группы, выход в плей-офф, финал и завершение. Счёт вносится прямо в клетке или матче."
        meta={<StatusPill status={tournament.status} />}
        actions={
          <>
            <Link href={`/organizer/tournaments/${tournament.id}`} className="btn btn-secondary btn-sm">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Карточка
            </Link>
            <Link href={`/organizer/tournaments/${tournament.id}/print`} className="btn btn-secondary btn-sm">
              <Printer className="size-3.5" aria-hidden="true" />
              Печать
            </Link>
          </>
        }
      />
      <div className="px-4 py-7 md:px-8 lg:px-10">
        <LiveTournamentDesk
          tournament={{
            id: tournament.id,
            slug: tournament.slug,
            title: tournament.title,
            format: tournament.format,
            type: tournament.type,
            status: tournament.status,
          }}
          confirmedCount={confirmed}
          initialMatches={matches}
          initialBracket={bracket}
        />
      </div>
    </>
  );
}
