import type { Metadata } from "next";
import { getHomeData, getRankingPage, loadPublicCategories } from "@/lib/data";
import { OtlaRatingBoard } from "@/components/otla/OtlaRatingBoard";
import { toRankRows } from "@/components/otla/rank";

export const metadata: Metadata = {
  title: "Рейтинг",
  description: "Рейтинг игроков OTLA: очки, Elo и динамика.",
};

export default async function RatingPage() {
  const [page, home, categories] = await Promise.all([getRankingPage(), getHomeData(), loadPublicCategories()]);
  return (
    <>
      <OtlaRatingBoard rows={toRankRows(page.rows)} mode="page" tournamentCount={home.stats.completedTournaments || home.stats.tournaments} categories={categories} />
      <section className="how" id="how" style={{ scrollMarginTop: 96 }}>
        <div className="wrap">
          <div className="how-head" data-reveal>
            <div className="sec-num">Как это считается</div>
            <h2 className="display">Прозрачная <em>арифметика</em></h2>
            <p>Рейтинг нельзя купить или получить за регистрацию. В зачёт идут только сыгранные матчи взрослых любительских турниров.</p>
          </div>
          <div className="how-grid" data-reveal>
            <div className="how-item">
              <b>01</b>
              <h3>Очки за 52 недели</h3>
              <p>В зачёт попадают лучшие 10 одиночных и 5 парных результатов. Старые турниры сгорают ровно через год после финала.</p>
            </div>
            <div className="how-item">
              <b>02</b>
              <h3>Elo для посева</h3>
              <p>Каждый матч меняет рейтинг силы: победа над сильным соперником даёт больше, чем над слабым. По Elo строится сетка.</p>
            </div>
            <div className="how-item">
              <b>03</b>
              <h3>Категория — по игре</h3>
              <p>Организатор пересматривает категорию после серии турниров. Можно расти от 5 категории до 2 категории, не меняя профиль.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
