import Link from "next/link";
import { CalendarClock, CircleDot, FileEdit, Plus, Trophy, Wallet } from "lucide-react";
import { listOrganizerTournaments } from "@/lib/data";
import { tournamentsCollectedFeesForYear } from "@/lib/domain";
import { formatMoney, plural } from "@/lib/utils";
import { OrganizerHeader, OrgStat } from "@/components/organizer/OrganizerUI";
import { OrganizerTournamentTable } from "@/components/organizer/OrganizerTournamentTable";
import { requireCapabilitySession } from "@/lib/organizer-access";

export default async function OrganizerTournamentsPage() {
  await requireCapabilitySession("tournaments");
  const tournaments = await listOrganizerTournaments();
  const live = tournaments.filter((item) => item.status === "live").length;
  const open = tournaments.filter((item) => item.status === "registration_open").length;
  const soon = tournaments.filter((item) => item.status === "registration_soon").length;
  const drafts = tournaments.filter((item) => item.status === "draft").length;
  const hidden = tournaments.filter((item) => item.isHidden).length;
  const year = new Date().getFullYear();
  const yearTournaments = tournaments.filter(
    (item) => new Date(item.startsAt).getFullYear() === year,
  ).length;
  const yearFees = tournamentsCollectedFeesForYear(tournaments, year);

  return (
    <>
      <OrganizerHeader
        eyebrow="Календарь сезона"
        title="Турниры"
        description="Каждый турнир открывается отдельно: участники, сетка, матчи и галерея. Здесь же можно скрыть турнир с сайта или удалить его."
        actions={
          <Link href="/organizer/tournaments/new" className="btn btn-primary btn-sm">
            <Plus className="size-4" aria-hidden="true" />
            Новый турнир
          </Link>
        }
      />

      <div className="space-y-6 px-4 py-7 md:px-8 lg:px-10">
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-5">
          <OrgStat label="Всего турниров" value={tournaments.length} icon={<Trophy className="size-4" />} tone="neutral" />
          <OrgStat label="Идут сейчас" value={live} icon={<CircleDot className="size-4" />} tone="negative" hint={live > 0 ? "Матчи на корте" : "Нет активных матчей"} />
          <OrgStat label="Регистрация открыта" value={open} icon={<CalendarClock className="size-4" />} tone="positive" hint={`${soon} откроются скоро`} />
          <OrgStat label="Черновики" value={drafts} icon={<FileEdit className="size-4" />} tone="warning" hint={hidden > 0 ? `Скрыто с сайта: ${hidden}` : "Не опубликованы"} />
          <OrgStat
            label={`Взносы за ${year} год`}
            value={formatMoney(yearFees)}
            icon={<Wallet className="size-4" />}
            tone="positive"
            hint={`${yearTournaments} ${plural(yearTournaments, "турнир", "турнира", "турниров")} · по подтверждённым заявкам`}
          />
        </div>

        <OrganizerTournamentTable tournaments={tournaments} />
      </div>
    </>
  );
}
