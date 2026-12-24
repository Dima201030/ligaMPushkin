import type { Metadata } from "next";
import Link from "next/link";
import { CLUB } from "@/lib/domain";
import { ArrowIcon } from "@/components/otla/icons";

export const metadata: Metadata = {
  title: "Контакты",
  description: "Связаться с OTLA: вопросы по платформе, турнирам и доступам.",
};

export default function ContactsPage() {
  return (
    <>
      <section className="page-hero">
        <span className="ghost" aria-hidden="true">СВЯЗЬ</span>
        <div className="wrap page-hero-in">
          <h1 className="display" data-reveal>Написать <em>в Telegram</em></h1>
          <div className="hero-aside" data-reveal data-delay="1">
            <p>Канал связи — личный Telegram. Вопросы по платформе, турнирам и доступам.</p>
            <a className="btn btn-primary" href={CLUB.telegramUrl} target="_blank" rel="noreferrer">
              @{CLUB.telegram} <ArrowIcon />
            </a>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap otla-split">
          <div>
            <div className="sec-num">Связь</div>
            <h2 className="display">@{CLUB.telegram}</h2>
            <p className="otla-prose" style={{ marginTop: 18 }}>
              Без формы и телефона: одно сообщение — и можно обсудить детали запуска, заявки или рейтинга.
            </p>
            <p style={{ marginTop: 24 }}>
              <Link className="link-line" href="/about">О лиге <ArrowIcon /></Link>
            </p>
          </div>
          <div className="otla-panel">
            <h3>Что стоит написать сразу</h3>
            <ul className="otla-prose" style={{ marginTop: 16 }}>
              <li>Сколько турниров планируете в сезоне и какие форматы используете.</li>
              <li>Кто ведёт заявки и результаты сейчас.</li>
              <li>Нужен ли публичный календарь и рейтинг.</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
