import type { Metadata } from "next";
import Link from "next/link";
import { getArchiveYears, listArchive, loadPublicCategories } from "@/lib/data";
import { tournamentPath } from "@/lib/club/tenant";
import { CATEGORY_BY_SLUG, TOURNAMENT_TYPES, TYPE_BY_VALUE, publicCategoryName, uniquePublicCategories } from "@/lib/domain";
import type { CategorySlug, TournamentType } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { dayNum, monthShort, tournamentCategoryLabel, yearNum } from "@/components/otla/helpers";
import { ArrowIcon } from "@/components/otla/icons";

export const metadata: Metadata = {
  title: "Архив турниров",
  description: "Все прошедшие турниры OTLA: победители, результаты и фильтры.",
};

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; category?: string; type?: string }>;
}) {
  const params = await searchParams;
  const year = params.year ? Number(params.year) : undefined;
  const category =
    params.category && params.category in CATEGORY_BY_SLUG
      ? (params.category as CategorySlug)
      : undefined;
  const type =
    params.type && TOURNAMENT_TYPES.some((item) => item.value === params.type)
      ? (params.type as TournamentType)
      : undefined;

  const [tournaments, years, categories] = await Promise.all([
    listArchive({ year, category, type }),
    getArchiveYears(),
    loadPublicCategories(),
  ]);

  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">АРХИВ</span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>Архив <em>турниров</em></h1>
          <div className="hero-aside">
            <p>Завершённые турниры платформы. Победители и результаты по годам и категориям.</p>
            <div className="facts">
              <span><b>{tournaments.length}</b> по фильтру</span>
              <span>{years.join(" · ")}</span>
            </div>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <form action="/archive" className="otla-panel" style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <label className="field">
              <span>Год</span>
              <select name="year" defaultValue={params.year ?? ""}>
                <option value="">Все годы</option>
                {years.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Категория</span>
              <select name="category" defaultValue={params.category ?? ""}>
                <option value="">Все категории</option>
                {uniquePublicCategories(categories).map((item) => (
                  <option key={item.slug} value={item.slug}>{publicCategoryName(item.slug)}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Тип</span>
              <select name="type" defaultValue={params.type ?? ""}>
                <option value="">Все типы</option>
                {TOURNAMENT_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn-primary">Применить</button>
          </form>

          <div className="tour-list" style={{ marginTop: 28 }}>
            {tournaments.map((tournament) => (
              <Link
                key={tournament.id}
                className="tour-row"
                href={tournamentPath(tournament.clubSlug, tournament.slug)}
                data-switch={`tournament:${tournament.id}`}
              >
                <div className="tour-date"><b>{dayNum(tournament.startsAt)}</b><span>{monthShort(tournament.startsAt)}<br />{yearNum(tournament.startsAt)}</span></div>
                <div className="tour-main">
                  <span className="tag">{tournamentCategoryLabel(tournament.title, tournament.category)}</span>
                  <span className="tour-name">{tournament.title}</span>
                  <div className="tour-meta">
                    <span>{formatDate(tournament.startsAt)}</span>
                    <span>{TYPE_BY_VALUE[tournament.type].label}</span>
                  </div>
                </div>
                <span className="tour-arr"><ArrowIcon /></span>
              </Link>
            ))}
          </div>
          {tournaments.length === 0 ? (
            <p className="otla-empty">По этим фильтрам турниров нет. Выберите другой год или категорию.</p>
          ) : null}
        </div>
      </section>
    </>
  );
}
