import type { Metadata } from "next";
import Link from "next/link";
import { MonitorPlay } from "lucide-react";
import { listOrganizerTournaments } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/utils";
import { StatusPill } from "@/components/ui/Badges";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { requireAnyCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = { title: "Панель" };

const RUNNABLE = new Set(["live", "registration_closed", "scheduled"]);

export default async function OrganizerPanelPage() {
  await requireAnyCapabilitySession(["scores", "tournaments"]);
  const tournaments = await listOrganizerTournaments();
  const live = tournaments.filter((item) => item.status === "live");
  const ready = tournaments.filter((item) => item.status !== "live" && RUNNABLE.has(item.status));
  const rest = tournaments.filter((item) => item.status !== "live" && !RUNNABLE.has(item.status));

  return (
    <>
      <OrganizerHeader
        eyebrow="Проведение"
        title="Панель"
        description="Отсюда открывается проведение турнира: сетка, счёт в клетках и завершение."
      />
      <div className="space-y-8 px-4 py-7 md:px-8 lg:px-10">
        <TournamentRunList title="Идут сейчас" items={live} empty="Сейчас нет турниров в статусе «идёт»." />
        <TournamentRunList title="Можно проводить" items={ready} empty="Нет турниров, готовых к проведению." />
        <TournamentRunList title="Остальные турниры" items={rest} empty="Других турниров нет." />
      </div>
    </>
  );
}

function TournamentRunList({
  title,
  items,
  empty,
}: {
  title: string;
  items: Awaited<ReturnType<typeof listOrganizerTournaments>>;
  empty: string;
}) {
  return (
    <Panel title={title} description={`${items.length} турниров`}>
      {items.length === 0 ? (
        <p className="py-6 text-sm text-ink-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[0.95rem] font-medium text-ink">
                  <MonitorPlay className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  {item.title}
                </p>
                <p className="mt-1 text-[0.68rem] uppercase tracking-[0.14em] text-ink-muted">
                  {formatDate(item.startsAt)} · {formatTime(item.startsAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status={item.status} />
                <Link href={`/organizer/tournaments/${item.id}/live`} className="btn btn-primary btn-sm">
                  Открыть панель
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
