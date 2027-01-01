import Link from "next/link";
import { getRatingDesk } from "@/lib/data";
import { CATEGORIES, RATING_RULES } from "@/lib/domain";
import { formatNumber, formatRating } from "@/lib/utils";
import { OrganizerHeader } from "@/components/organizer/OrganizerUI";
import { RatingBoard } from "@/components/organizer/RatingBoard";
import {
  ManualAdjustment,
  RatingCalculatorHint,
  RatingLegend,
  RecalculateRating,
} from "@/components/organizer/RatingTools";
import { requireAnyCapabilitySession } from "@/lib/organizer-access";
import { SeasonYear } from "@/components/SeasonYear";

export default async function OrganizerRatingsPage() {
  await requireAnyCapabilitySession(["ratings", "club_content"]);
  const { ranking, history, players } = await getRatingDesk();
  const averageRating = ranking.length
    ? Math.round(ranking.reduce((sum, row) => sum + row.rating, 0) / ranking.length)
    : 0;
  const ratings = ranking.map((row) => row.rating);
  const improved = ranking.filter((row) => row.previousPosition > 0 && row.position < row.previousPosition).length;
  const dropped = ranking.filter((row) => row.previousPosition > 0 && row.position > row.previousPosition).length;
  const leader = ranking[0];
  const counts = CATEGORIES.map((category) => ({
    category: category.slug,
    count: players.filter((player) => player.category === category.slug).length,
  })).filter((item) => item.count > 0);
  const minRating = ratings.length ? Math.min(...ratings) : 0;
  const maxRating = ratings.length ? Math.max(...ratings) : 0;

  return (
    <>
      <OrganizerHeader
        eyebrow={<>База · рейтинг сезона <SeasonYear /></>}
        title="Рейтинг и очки"
        description="Очки копятся за турниры, Elo — за подтверждённые матчи. Пересчёт таблицы не меняет сетку и историю матчей."
        actions={
          <>
            <Link href="/organizer/players" className="abtn">
              Все игроки
            </Link>
            <a href="#calc" className="abtn abtn--primary">
              Пересчитать после турнира
            </a>
          </>
        }
      />

      <div className="statline">
        <div className="stat">
          <span className="stat-k">Лидер сезона</span>
          <span className="stat-v">{leader ? formatNumber(leader.points) : "—"}</span>
          <span className="stat-h">
            {leader ? `${leader.player.lastName} ${leader.player.firstName}` : "Пока нет строк рейтинга"}
          </span>
        </div>
        <div className="stat">
          <span className="stat-k">Игроков в рейтинге</span>
          <span className="stat-v">{ranking.length}</span>
          <span className="stat-h">сезон <SeasonYear /></span>
        </div>
        <div className="stat">
          <span className="stat-k">Средний Elo</span>
          <span className="stat-v">{averageRating || "—"}</span>
          <span className="stat-h">
            {ratings.length ? `разброс — от ${formatRating(minRating)} до ${formatRating(maxRating)}` : "нет данных"}
          </span>
        </div>
        <div className="stat">
          <span className="stat-k">Движение позиций</span>
          <span className="stat-v">{improved + dropped}</span>
          <span className="stat-h">
            <em>{improved}</em> выросли · {dropped} опустились
          </span>
        </div>
      </div>

      <div className="rating-grid">
        <RatingBoard ranking={ranking} />
        <aside className="rating-side">
          <section className="pnl calc" id="calc">
            <div className="pnl-head">
              <div>
                <div className="pnl-eyebrow">Пересчёт</div>
                <h2 className="pnl-title">Снимок сезона</h2>
              </div>
            </div>
            <div className="pnl-body adm-legacy">
              <RecalculateRating playersCount={players.length} />
            </div>
          </section>
          <section className="pnl rrules">
            <div className="pnl-head">
              <div>
                <div className="pnl-eyebrow">Правила</div>
                <h2 className="pnl-title">Начисление</h2>
              </div>
            </div>
            <div className="pnl-body">
              <ol className="rrules-list">
                {RATING_RULES.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ol>
              <RatingCalculatorHint />
            </div>
          </section>
          <section className="pnl">
            <div className="pnl-head">
              <div>
                <div className="pnl-eyebrow">Корректировка</div>
                <h2 className="pnl-title">Ручные правки</h2>
              </div>
            </div>
            <div className="pnl-body adm-legacy">
              <ManualAdjustment
                players={players.map((player) => ({
                  id: player.id,
                  name: `${player.lastName} ${player.firstName}`,
                  firstName: player.firstName,
                  lastName: player.lastName,
                  rating: player.rating,
                  category: player.category,
                }))}
              />
            </div>
          </section>
          <section className="pnl">
            <div className="pnl-head">
              <div>
                <div className="pnl-eyebrow">Категории</div>
                <h2 className="pnl-title">Состав базы</h2>
              </div>
            </div>
            <div className="pnl-body adm-legacy">
              <RatingLegend counts={counts} />
              {history.length === 0 ? <p className="org-empty">История начислений пока пуста.</p> : null}
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}
