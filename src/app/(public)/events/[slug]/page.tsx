import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventBySlug, listEvents } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/utils";
import { userMediaSrc } from "@/lib/media";
import { ArrowIcon } from "@/components/otla/icons";
import { OtlaImg } from "@/components/otla/OtlaImg";

const KIND_LABEL = {
  tournament: "Турнир",
  camp: "Кэмп",
  school: "Школа",
  club: "Организатор",
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "Мероприятие не найдено" };
  return { title: event.title, description: event.description };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const other = (await listEvents()).filter((item) => item.id !== event.id).slice(0, 3);
  const date = new Date(event.startsAt);

  return (
    <div data-switch={`event:${event.id}`}>
      <section className="page-hero">
        <div className="wrap page-hero-in">
          <div>
            <div className="eyebrow">{KIND_LABEL[event.kind]}</div>
            <h1 className="display" data-reveal>{event.title}</h1>
          </div>
          <div className="hero-aside">
            <p>{event.description}</p>
            <div className="facts">
              <span>{formatDate(date)}</span>
              <span>{formatTime(date)}</span>
              <span>{event.location}</span>
            </div>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          {userMediaSrc(event.coverUrl) ? (
            <figure className="season-photo is-upload">
              <OtlaImg src={userMediaSrc(event.coverUrl)} alt={event.title} />
            </figure>
          ) : null}
          <div className="otla-prose" style={{ marginTop: 28 }}>
            <p>{event.description}</p>
            {typeof event.seatsLeft === "number" ? <p>Свободно мест: {event.seatsLeft}.</p> : null}
          </div>
          <p style={{ marginTop: 24 }}>
            <Link className="btn btn-primary" href="/contacts">Спросить организатора <ArrowIcon /></Link>
          </p>
          {other.length > 0 ? (
            <div className="about-journal-list" style={{ marginTop: 48 }}>
              {other.map((item) => (
                <Link className="aj-row" href={`/events/${item.slug}`} key={item.id}>
                  <span className="date">{formatDate(item.startsAt)}</span>
                  <h3>{item.title}</h3>
                  <p>{item.location}</p>
                  <span className="cat">{KIND_LABEL[item.kind]}</span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
