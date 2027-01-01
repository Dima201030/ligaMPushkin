import type { Metadata } from "next";
import { listTournamentsChecked, loadPublicCategories } from "@/lib/data";
import { fetchClubs } from "@/lib/api/clubs";
import type { Tournament } from "@/lib/types";
import { OtlaTournamentsBoard } from "@/components/otla/OtlaTournamentsBoard";
import { SeasonYear } from "@/components/SeasonYear";
import { plural } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Календарь сезона",
  description: "Все турниры OTLA: даты, клубы, категории и запись.",
};

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const params = await searchParams;
  const [upcoming, completed, clubs, categories] = await Promise.all([
    listTournamentsChecked({ status: "upcoming" }),
    listTournamentsChecked({ status: "completed" }),
    fetchClubs({ absolute: true }).catch(() => []),
    loadPublicCategories(),
  ]);
  const tournaments = upcoming.items as Tournament[];
  const finished = completed.items as Tournament[];
  const loadFailed = !upcoming.ok || !completed.ok;

  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true"><SeasonYear /></span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>Календарь <em>сезона</em></h1>
          <div className="hero-aside" data-reveal data-delay="1">
            <p>Все турниры лиги в одном списке: категория, клуб, формат и свободные места. Запись открывается за четыре недели до старта.</p>
            <div className="facts">
              <span><b>{tournaments.length + finished.length}</b> {plural(tournaments.length + finished.length, "турнир", "турнира", "турниров")}</span>
              <span><b>{clubs.length}</b> {plural(clubs.length, "клуб", "клуба", "клубов")}</span>
              <span>Сезон <SeasonYear /></span>
            </div>
          </div>
        </div>
      </section>
      {loadFailed ? <p className="wrap otla-empty">Не удалось загрузить календарь. Обновите страницу.</p> : null}
      <OtlaTournamentsBoard
        upcoming={tournaments}
        completed={finished}
        initialView={params.view === "completed" ? "completed" : undefined}
        categories={categories}
      />
    </>
  );
}
