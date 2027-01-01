import type { Metadata } from "next";
import Link from "next/link";
import { fetchClubs } from "@/lib/api/clubs";
import { listNews } from "@/lib/data";
import { getHomeData } from "@/lib/data";
import { SeasonYear } from "@/components/SeasonYear";
import { formatClubName, formatDate, plural, publicCity } from "@/lib/utils";
import { ArrowIcon, mockPhoto } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";

export const metadata: Metadata = {
  title: "О лиге",
  description: "Как устроена OTLA: правила, клубы, сезон и вход в лигу.",
};

export default async function AboutPage() {
  const [clubs, news, home] = await Promise.all([
    fetchClubs({ absolute: true }).catch(() => []),
    listNews().catch(() => []),
    getHomeData(),
  ]);

  return (
    <>
      <section className="about-hero">
        <div className="wrap about-hero-grid">
          <div className="about-hero-copy">
            <div>
              <div className="eyebrow" data-reveal>О лиге · сезон <SeasonYear /></div>
              <h1 className="display" data-reveal>Для тех, кто выходит <em>на корт</em></h1>
              <p className="lead" data-reveal data-delay="1">OTLA — Open Tennis League Association. Мы собрали взрослые любительские турниры в одну систему: понятный календарь, честные сетки и рейтинг, который считается только по сыгранным матчам.</p>
            </div>
            <div className="about-hero-foot" data-reveal data-delay="1">
              <div className="about-facts">
                <span><b>{home.stats.players}</b> {plural(home.stats.players, "игрок", "игрока", "игроков")}</span>
                <span><b>{home.stats.tournaments}</b> {plural(home.stats.tournaments, "турнир", "турнира", "турниров")}</span>
                <span><b>{clubs.length}</b> {plural(clubs.length, "клуб", "клуба", "клубов")}</span>
              </div>
              <a className="link-line" href="#join">Как попасть в лигу <ArrowIcon /></a>
            </div>
          </div>
          <figure className="about-hero-photo" data-reveal data-delay="1">
            <OtlaImg src="/otla/img/clay-lines-duo.webp" alt="Разметка теннисного корта, вид сверху" />
            <figcaption><b>Разметка корта</b><span>OTLA · сезон <SeasonYear /></span></figcaption>
          </figure>
        </div>
      </section>

      <section className="sec about-steps" id="rules">
        <div className="wrap steps-grid">
          <div className="steps-intro" data-reveal>
            <div className="sec-num">01 / Путь игрока</div>
            <h2 className="display">Четыре шага <em>до корта</em></h2>
            <p>Без взносов на сайте и онлайн-оплат. Профиль, подтверждение и заявка на турнир.</p>
          </div>
          <div className="steps-list" data-reveal data-delay="1">
            <div className="step-row"><b>01</b><div><h3>Создайте профиль</h3><p>Имя, фамилия, email и предварительный уровень игры.</p></div></div>
            <div className="step-row"><b>02</b><div><h3>Подтвердите уровень</h3><p>Организатор проверяет заявку, уточняет категорию и открывает запись на турниры.</p></div></div>
            <div className="step-row"><b>03</b><div><h3>Выберите турнир</h3><p>В календаре видно категорию, формат, клуб и свободные места. Если мест нет — лист ожидания.</p></div></div>
            <div className="step-row"><b>04</b><div><h3>Играйте и следите за рейтингом</h3><p>Сетка, время, корт и счёт появляются на странице турнира. После финала очки и Elo пересчитываются.</p></div></div>
          </div>
        </div>
      </section>

      <section className="sec about-clubs" id="clubs">
        <div className="wrap">
          <div className="about-clubs-head" data-reveal>
            <div className="sec-num">02 / Клубы</div>
            <h2 className="display">Площадки <em>сезона</em></h2>
            <p>Клубы-организаторы лиги. У каждой площадки свои корты и свои турниры сезона.</p>
          </div>
          <div className="club-cards">
            {clubs.length === 0 ? <p className="otla-empty">Клубы появятся после публикации организаторов.</p> : null}
            {clubs.map((club, index) => (
              <Link
                key={club.id}
                className={`club-tile ${index === 0 || index === clubs.length - 1 ? "club-tile--wide" : "club-tile--q"} club-tile--tall`}
                href={`/clubs/${club.slug}`}
                data-reveal
              >
                <OtlaImg src={mockPhoto(index)} alt="" />
                <span className="idx">{String(index + 1).padStart(2, "0")}</span>
                <h3>{formatClubName(club.name)}</h3>
                <p>{publicCity(club.city) || "Площадка лиги"}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="sec about-journal" id="journal">
        <div className="wrap">
          <div className="about-clubs-head" data-reveal>
            <div className="sec-num">03 / Новости</div>
            <h2 className="display">Новости <em>с корта</em></h2>
            <p>Итоги турниров и материалы организаторов.</p>
          </div>
          <div className="about-journal-list" data-reveal>
            {news.slice(0, 4).map((post) => (
              <Link className="aj-row" href={`/news/${post.slug}`} key={post.id}>
                <span className="date">{formatDate(post.publishedAt)}</span>
                <h3>{post.title}</h3>
                {post.excerpt && post.excerpt.trim() !== post.title.trim() ? <p>{post.excerpt}</p> : null}
                <span className="cat">{post.tag || "Лига"}</span>
              </Link>
            ))}
            {news.length === 0 ? <p className="otla-empty">Публикаций пока нет.</p> : null}
          </div>
        </div>
      </section>

      <section className="about-join" id="join">
        <div className="wrap join-grid">
          <div className="join-main" data-reveal>
            <div>
              <div className="sec-num">04 / Вход в лигу</div>
              <h2 className="display">Начните <em>с заявки</em></h2>
              <p style={{ marginTop: 22 }}>Заполните короткую анкету — организатор свяжется, сверит уровень и подскажет ближайший турнир. Взнос оплачивается на месте.</p>
            </div>
            <div className="join-actions">
              <Link className="btn btn-primary" href="/register">Подать заявку <ArrowIcon /></Link>
              <Link className="btn" href="/tournaments">Сначала посмотреть календарь</Link>
            </div>
          </div>
          <aside className="join-org" data-reveal data-delay="1">
            <span className="tag tag-soft">Организаторам</span>
            <h3>Проведите турнир под флагом OTLA</h3>
            <p>Платформа берёт рутину: заявки, сетки, расписание, счёт и рейтинг.</p>
            <ul>
              <li>Заявки, лист ожидания и подтверждение игроков</li>
              <li>Сетки: олимпийская система, круговой этап, группы с плей-офф</li>
              <li>Расписание, корты, ввод счёта и печать сеток</li>
              <li>Рейтинг сезона и история каждого матча</li>
            </ul>
            <Link className="org-link" href="/contacts">Связаться с организатором <ArrowIcon /></Link>
          </aside>
        </div>
      </section>
    </>
  );
}
