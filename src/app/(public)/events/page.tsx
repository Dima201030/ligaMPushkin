import type { Metadata } from "next";
import Link from "next/link";
import { listEvents } from "@/lib/data";
import { formatDate } from "@/lib/utils";
import { ArrowIcon } from "@/components/otla/icons";

export const metadata: Metadata = {
  title: "Мероприятия",
  description: "Календарь OTLA: турниры, матчевые встречи и события организаторов.",
};

export default async function EventsPage() {
  const events = await listEvents();

  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">СОБЫТ</span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>Мероприятия <em>лиги</em></h1>
          <div className="hero-aside">
            <p>События, которые организаторы опубликовали на платформе.</p>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          {events.length === 0 ? (
            <p className="otla-empty">Мероприятий пока нет.</p>
          ) : (
            <div className="about-journal-list">
              {events.map((event) => (
                <Link className="aj-row" href={`/events/${event.slug}`} key={event.id} data-switch={`event:${event.id}`}>
                  <span className="date">{formatDate(event.startsAt)}</span>
                  <h3>{event.title}</h3>
                  <p>{event.description}</p>
                  <span className="cat">{event.location}</span>
                </Link>
              ))}
            </div>
          )}
          <p style={{ marginTop: 28 }}>
            <Link className="link-line" href="/tournaments">Календарь турниров <ArrowIcon /></Link>
          </p>
        </div>
      </section>
    </>
  );
}
