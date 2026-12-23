import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrganizerPrintSheet, getOrganizerTournament } from "@/lib/data";
import { formatDate } from "@/lib/utils";
import { TournamentPrintSheet } from "@/components/organizer/TournamentPrintSheet";
import "./print-sheet.css";
import { requireAnyCapabilitySession } from "@/lib/organizer-access";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await getOrganizerTournament(id);
  return { title: data ? `Печать · ${data.tournament.title}` : "Печать сетки" };
}

export default async function OrganizerTournamentPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await requireAnyCapabilitySession(["brackets", "tournaments"]);
  const data = await getOrganizerPrintSheet(id);
  if (!data) notFound();

  const venue = data.tournament.venue?.name?.trim();
  const subtitle = [formatDate(data.tournament.startsAt), venue].filter(Boolean).join(" · ");

  return (
    <TournamentPrintSheet
      tournamentId={data.tournament.id}
      title={data.tournament.title}
      subtitle={subtitle}
      format={data.format}
      sheet={data.sheet}
    />
  );
}
