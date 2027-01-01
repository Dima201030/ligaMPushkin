import type { Metadata } from "next";
import Link from "next/link";
import { listOrganizerTournaments } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/utils";
import { STATUS_BY_VALUE } from "@/lib/domain";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { OwnerElementSwitch } from "@/components/organizer/OwnerElementSwitch";
import { Switchable } from "@/components/organizer/Switchable";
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
        title="Панель турнира"
        description="Отсюда открывается проведение: сетка, счёт в клетках и завершение."
      />
      <div className="org-stack">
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
    <Panel title={title} description={`${items.length}`}>
      {items.length === 0 ? (
        <p className="org-empty">{empty}</p>
      ) : (
        <div className="tlist">
          {items.map((item) => (
            <Switchable kind="tournament" itemKey={item.id} key={item.id}>
            <article className="trow trow--run">
              <div className="trow-main">
                <h3 className="trow-name">{item.title}</h3>
                <div className="trow-meta">
                  <span>
                    {formatDate(item.startsAt)} · {formatTime(item.startsAt)}
                  </span>
                </div>
              </div>
              <div className="trow-status">
                <span className={item.status === "live" ? "pill pill--live" : "pill pill--muted"}>
                  <i />
                  {STATUS_BY_VALUE[item.status]?.label ?? item.status}
                </span>
              </div>
              <Link href={`/organizer/tournaments/${item.id}/live`} className="abtn abtn--primary abtn--sm">
                Открыть панель
              </Link>
              <OwnerElementSwitch kind="tournament" itemKey={item.id} label={item.title} />
            </article>
            </Switchable>
          ))}
        </div>
      )}
    </Panel>
  );
}
