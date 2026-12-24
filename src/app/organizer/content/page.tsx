import Link from "next/link";
import { getContentDesk } from "@/lib/data";
import { formatDateShort } from "@/lib/utils";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { ContentManager } from "@/components/organizer/ContentManager";
import { requireCapabilitySession } from "@/lib/organizer-access";

export default async function OrganizerContentPage() {
  await requireCapabilitySession("club_content");
  const { news, events } = await getContentDesk();
  const nextEvent = [...events].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))[0];
  const totalReading = news.reduce((sum, post) => sum + post.readingTime, 0);

  return (
    <>
      <OrganizerHeader
        eyebrow="Контент платформы"
        title="Новости и события"
        description="Публикуйте анонсы, итоги турниров и события платформы. Материалы сразу появляются на главной странице сайта."
        actions={
          <Link href="https://otla.space/news" className="abtn">
            Открыть сайт
          </Link>
        }
      />

      <div className="statline">
        <div className="stat">
          <span className="stat-k">Новостей</span>
          <span className="stat-v">{news.length}</span>
          <span className="stat-h">опубликовано</span>
        </div>
        <div className="stat">
          <span className="stat-k">Событий</span>
          <span className="stat-v">{events.length}</span>
          <span className="stat-h">встречи и турниры</span>
        </div>
        <div className="stat">
          <span className="stat-k">Объём материалов</span>
          <span className="stat-v">{totalReading} мин</span>
          <span className="stat-h">суммарное время чтения</span>
        </div>
        <div className="stat">
          <span className="stat-k">Ближайшее событие</span>
          <span className="stat-v">{nextEvent ? formatDateShort(nextEvent.startsAt) : "—"}</span>
          <span className="stat-h">{nextEvent?.title || "событий нет"}</span>
        </div>
      </div>

      <div className="an-layout">
        <div className="adm-legacy">
          <ContentManager
            news={news.map((post) => ({
              id: post.id,
              slug: post.slug,
              title: post.title,
              excerpt: post.excerpt,
              body: post.body,
              images: post.images ?? [],
              tag: post.tag,
              author: post.author,
              publishedAt: post.publishedAt,
              readingTime: post.readingTime,
              coverUrl: post.coverUrl,
              status: "status" in post ? String(post.status) : "published",
            }))}
            events={events.map((event) => ({
              id: event.id,
              slug: event.slug,
              title: event.title,
              kind: event.kind,
              startsAt: event.startsAt,
              location: event.location,
              seatsLeft: event.seatsLeft,
              status: "status" in event ? String(event.status) : "published",
            }))}
          />
        </div>
        <aside className="an-side">
          <Panel title="Редакционный чек-лист" description="Чтобы материал хорошо читался">
            <ol className="checks">
              {[
                "Заголовок до 60 символов: понятно, о чём и когда.",
                "Первый абзац — суть: кто, где, когда, результат.",
                "Одна обложка 16:9, без мелкого текста на фото.",
                "Имена игроков — полностью, как в профиле игрока.",
                "Ссылка на турнир или событие в первом абзаце.",
              ].map((item, index) => (
                <li key={item}>
                  <b>{String(index + 1).padStart(2, "0")}</b>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="Последние материалы">
            {news.length === 0 ? (
              <p className="org-empty">Материалов пока нет.</p>
            ) : (
              <ul className="content-recent">
                {news.slice(0, 4).map((post) => (
                  <li key={post.id}>
                    <Link href={`https://otla.space/news/${post.slug}`}>{post.title}</Link>
                    <p className="ahead-desc">
                      {formatDateShort(post.publishedAt)} · {post.tag}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </aside>
      </div>
    </>
  );
}
