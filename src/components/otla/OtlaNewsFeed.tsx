import Link from "next/link";
import { formatDate } from "@/lib/utils";
import type { HomeNewsFeedItem } from "@/lib/home-news-feed";
import { OtlaImg } from "@/components/otla/OtlaImg";
import { NewsFeedList } from "@/components/otla/NewsFeedList";

export function OtlaNewsFeed({ items }: { items: HomeNewsFeedItem[] }) {
  if (items.length === 0) {
    return <p className="otla-empty">Новостей пока нет.</p>;
  }

  return (
    <NewsFeedList>
      {items.map((item) => (
        <li className="news-feed-card" key={item.id}>
          <Link href={item.href}>
            {item.imageUrl ? (
              <figure className="news-feed-media">
                <OtlaImg src={item.imageUrl} alt="" />
              </figure>
            ) : null}
            <div className="news-feed-body">
              <div className="news-feed-meta">
                <b>{item.label}</b>
                {item.at ? <span>{formatDate(item.at)}</span> : null}
              </div>
              <h3>{item.title}</h3>
              {item.excerpt ? <p>{item.excerpt}</p> : null}
            </div>
          </Link>
        </li>
      ))}
    </NewsFeedList>
  );
}
