import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getNewsBySlug, listNews } from "@/lib/data";
import { formatDate } from "@/lib/utils";
import { userMediaSrc } from "@/lib/media";
import { ArrowIcon } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getNewsBySlug(slug);
  if (!post) return { title: "Новость не найдена" };
  return { title: post.title, description: post.excerpt };
}

export default async function NewsPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getNewsBySlug(slug);
  if (!post) notFound();
  const related = (await listNews()).filter((item) => item.id !== post.id).slice(0, 3);

  return (
    <div data-switch={`news:${post.id}`}>
      <section className="page-hero">
        <div className="wrap page-hero-in">
          <div>
            <div className="eyebrow">{post.tag || "Новости"} · {formatDate(post.publishedAt)}</div>
            <h1 className="display" data-reveal>{post.title}</h1>
          </div>
          <div className="hero-aside">
            {post.excerpt && post.excerpt.trim() !== post.title.trim() ? <p>{post.excerpt}</p> : null}
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          {userMediaSrc(post.coverUrl) ? (
            <figure className="season-photo is-upload">
              <OtlaImg src={userMediaSrc(post.coverUrl)} alt="" />
            </figure>
          ) : null}
          <div className="otla-prose" style={{ marginTop: 32 }}>
            {post.body.map((paragraph) => (
              <p key={paragraph.slice(0, 48)}>{paragraph}</p>
            ))}
          </div>
          {post.images?.some((image) => userMediaSrc(image.url)) ? (
            <div className="otla-news-photos">
              {post.images.filter((image) => userMediaSrc(image.url)).map((image) => (
                <span key={image.id} data-switch={`news_image:${image.id}`}>
                  <OtlaImg src={userMediaSrc(image.url)} alt="" />
                </span>
              ))}
            </div>
          ) : null}
          <p style={{ marginTop: 32 }}>
            <Link className="link-line" href="/news">Все публикации <ArrowIcon /></Link>
          </p>
          {related.length > 0 ? (
            <div className="about-journal-list" style={{ marginTop: 48 }}>
              {related.map((item) => (
                <Link className="aj-row" href={`/news/${item.slug}`} key={item.id} data-switch={`news:${item.id}`}>
                  <span className="date">{formatDate(item.publishedAt)}</span>
                  <h3>{item.title}</h3>
                  {item.excerpt && item.excerpt.trim() !== item.title.trim() ? <p>{item.excerpt}</p> : null}
                  <span className="cat">{item.tag || "Лига"}</span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
