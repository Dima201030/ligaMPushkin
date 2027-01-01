import Link from "next/link";
import { listOrganizerTournaments } from "@/lib/data";
import { tournamentsCollectedFeesForYear } from "@/lib/domain";
import { currentSeasonYear } from "@/lib/season";
import { SeasonYear } from "@/components/SeasonYear";
import { formatMoney, plural } from "@/lib/utils";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { OrganizerTournamentTable } from "@/components/organizer/OrganizerTournamentTable";
import { requireCapabilitySession } from "@/lib/organizer-access";

export default async function OrganizerTournamentsPage() {
  await requireCapabilitySession("tournaments");
  const tournaments = await listOrganizerTournaments();
  const live = tournaments.filter((item) => item.status === "live").length;
  const open = tournaments.filter((item) => item.status === "registration_open").length;
  const drafts = tournaments.filter((item) => item.status === "draft").length;
  const year = currentSeasonYear();
  const yearTournaments = tournaments.filter((item) => new Date(item.startsAt).getFullYear() === year).length;
  const yearFees = tournamentsCollectedFeesForYear(tournaments, year);

  return (
    <>
      <OrganizerHeader
        eyebrow={<>Реестр · сезон <SeasonYear /> · {tournaments.length} {plural(tournaments.length, "турнир", "турнира", "турниров")}</>}
        title="Турниры сезона"
        description="Каждый турнир открывается отдельно: участники, сетка, матчи и галерея. Здесь же можно скрыть турнир с сайта или удалить его."
        actions={
          <Link href="/organizer/tournaments/new" className="abtn abtn--primary">
            Создать турнир
          </Link>
        }
      />

      <div className="statline">
        <div className="stat">
          <span className="stat-k">Всего</span>
          <span className="stat-v">{tournaments.length}</span>
          <span className="stat-h">в реестре кабинета</span>
        </div>
        <div className="stat">
          <span className="stat-k">Идут сейчас</span>
          <span className="stat-v">{live}</span>
          <span className="stat-h">{live ? "есть матчи на корте" : "нет активных матчей"}</span>
        </div>
        <div className="stat">
          <span className="stat-k">Набор открыт</span>
          <span className="stat-v">{open}</span>
          <span className="stat-h">{drafts} черновиков</span>
        </div>
        <div className="stat">
          <span className="stat-k">Взносы <SeasonYear /></span>
          <span className="stat-v">{formatMoney(yearFees)}</span>
          <span className="stat-h">
            {yearTournaments} {plural(yearTournaments, "турнир", "турнира", "турниров")}
          </span>
        </div>
      </div>

      <OrganizerTournamentTable tournaments={tournaments} />

      <section className="newt">
        <div>
          <div className="ahead-eyebrow">Новый турнир</div>
          <h2>Соберите карточку за четыре шага</h2>
          <p>Клуб выбирается на карточке. Сетка, заявки и счёт остаются в существующих разделах кабинета.</p>
        </div>
        <ol className="newt-steps">
          <li>
            <b>01</b>
            <span>Основное</span>
          </li>
          <li>
            <b>02</b>
            <span>Формат</span>
          </li>
          <li>
            <b>03</b>
            <span>Заявки</span>
          </li>
          <li>
            <b>04</b>
            <span>Публикация</span>
          </li>
        </ol>
        <Link href="/organizer/tournaments/new" className="abtn abtn--primary">
          Открыть мастер
        </Link>
      </section>
    </>
  );
}
