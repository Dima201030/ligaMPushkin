import type { Metadata } from "next";
import Link from "next/link";
import { getMatchDeskSelection } from "@/lib/data";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { OwnerElementSwitch } from "@/components/organizer/OwnerElementSwitch";
import { Switchable } from "@/components/organizer/Switchable";
import { MatchScoreDesk } from "@/components/organizer/MatchScoreDesk";
import { STATUS_BY_VALUE } from "@/lib/domain";
import { formatDateShort } from "@/lib/utils";
import { requireCapabilitySession } from "@/lib/organizer-access";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Матчи и счёт" };

const STATUS_ORDER: Record<string, number> = {
  live: 0,
  scheduled: 1,
  registration_closed: 2,
  registration_open: 3,
  registration_soon: 4,
  draft: 5,
  completed: 6,
  cancelled: 7,
};

export default async function OrganizerMatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ tournament?: string }>;
}) {
  const { tournament: tournamentId } = await searchParams;
  await requireCapabilitySession("scores");
  const { tournaments, matches, selected, counts } = await getMatchDeskSelection(tournamentId);

  if (!selected) {
    const ordered = [...tournaments].sort(
      (a, b) => (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9),
    );
    return (
      <>
        <OrganizerHeader
          eyebrow="Матчи и результаты"
          title="Выберите турнир"
          description="Счёт и расписание ведутся отдельно для каждого турнира."
          actions={
            <Link href="/organizer/tournaments" className="abtn">
              Все турниры
            </Link>
          }
        />
        {ordered.length === 0 ? (
          <p className="org-empty">Турниров пока нет. Создайте турнир, чтобы вести расписание и вносить счёт.</p>
        ) : (
          <div className="tlist">
            {ordered.map((item) => {
              const stat = counts.get(item.id) ?? { live: 0, scheduled: 0, completed: 0, total: 0 };
              return (
                <Switchable kind="tournament" itemKey={item.id} key={item.id}>
                <div className="owner-row">
                <Link className="trow" href={`/organizer/matches?tournament=${item.id}`}>
                  <div className="tdate">
                    <b>{new Date(item.startsAt).getDate() || "—"}</b>
                    <span>{formatDateShort(item.startsAt)}</span>
                  </div>
                  <div className="trow-main">
                    <div className="trow-top">
                      <span className="cat" data-cat={item.category}>
                        {item.category}
                      </span>
                      <span>{item.clubName || item.venue?.name || "клуб не указан"}</span>
                    </div>
                    <h3 className="trow-name">{item.title}</h3>
                    <div className="trow-meta">
                      <span>идут {stat.live}</span>
                      <span>в расписании {stat.scheduled}</span>
                      <span>завершены {stat.completed}</span>
                    </div>
                  </div>
                  <div className="trow-status">
                    <span className={item.status === "live" ? "pill pill--live" : "pill pill--muted"}>
                      <i />
                      {STATUS_BY_VALUE[item.status]?.label ?? item.status}
                    </span>
                  </div>
                  <span className="trow-arrow">→</span>
                </Link>
                <OwnerElementSwitch kind="tournament" itemKey={item.id} label={item.title} />
                </div>
                </Switchable>
              );
            })}
          </div>
        )}
      </>
    );
  }

  const live = matches.filter((match) => match.status === "live").length;

  return (
    <>
      <OrganizerHeader
        eyebrow="Матчи и результаты · турнир"
        title={selected.title}
        description="Расписание и счёт только этого турнира. Победитель сразу переносится в следующий матч сетки."
        meta={
          <span className={live > 0 ? "pill pill--live" : "pill pill--muted"}>
            <i />
            {live} live · {matches.length} матчей
          </span>
        }
        actions={
          <>
            <Link href="/organizer/matches" className="abtn">
              Другой турнир
            </Link>
            <Link href={`/organizer/tournaments/${selected.id}`} className="abtn">
              Карточка турнира
            </Link>
            <Link href={`/organizer/tournaments/${selected.id}/live`} className="abtn abtn--primary">
              Панель
            </Link>
          </>
        }
      />
      <div className="adm-legacy">
        <MatchScoreDesk matches={matches} lockTournament />
      </div>
    </>
  );
}
