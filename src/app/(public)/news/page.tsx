import type { Metadata } from "next";
import Link from "next/link";
import { listNews } from "@/lib/data";
import { formatDate, readingTimeLabel } from "@/lib/utils";
import { userMediaSrc } from "@/lib/media";
import { ArrowIcon } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";

export const metadata: Metadata = {
  title: "Новости",
  description: "Новости OTLA: турниры, результаты и материалы организаторов.",
};

export default async function NewsPage() {
  const news = await listNews();
  const [featured, ...rest] = news;

  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">НОВО</span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>Новости <em>сезона</em></h1>
          <div className="hero-aside" data-reveal data-delay="1">
            <p>Итоги турниров, разборы и материалы организаторов.</p>
          </div>
        </div>
      </section>
      <section className="sec journal">
        <div className="wrap">
          {!featured ? (
            <p className="otla-empty">Публикаций пока нет.</p>
          ) : (
            <div className="journal-grid">
              <Link className={`journal-lead${userMediaSrc(featured.coverUrl) ? " is-upload" : ""}`} href={`/news/${featured.slug}`} data-reveal data-switch={`news:${featured.id}`}>
                <div className="ph">
                  <OtlaImg src={userMediaSrc(featured.coverUrl)} alt="" />
                  <span className="tag tag-solid">{featured.tag || "Новости"}</span>
                </div>
                <h3>{featured.title}</h3>
                <div className="meta"><span>{formatDate(featured.publishedAt)}</span><span>{readingTimeLabel(featured.readingTime)}</span></div>
              </Link>
              <div className="journal-side" data-reveal data-delay="1">
                {rest.map((post) => (
                  <Link className="journal-item" href={`/news/${post.slug}`} key={post.id} data-switch={`news:${post.id}`}>
                    <div className="top"><b>{post.tag || "Лига"}</b><span>{formatDate(post.publishedAt)}</span></div>
                    <h3>{post.title}</h3>
                    {post.excerpt && post.excerpt.trim() !== post.title.trim() ? <p>{post.excerpt}</p> : null}
                  </Link>
                ))}
                <Link className="link-line" href="/about#journal">О лиге <ArrowIcon /></Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
