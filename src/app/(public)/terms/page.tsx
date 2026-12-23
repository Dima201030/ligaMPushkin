import type { Metadata } from "next";
import Link from "next/link";
import { CLUB } from "@/lib/domain";
import { CONSENT_VERSION, OPERATOR } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Пользовательское соглашение",
  description: `Условия использования платформы ${CLUB.productName}.`,
};

export default function TermsPage() {
  return (
    <>
      <section className="page-hero">
        <div className="wrap page-hero-in">
          <h1 className="display">Пользовательское <em>соглашение</em></h1>
          <div className="hero-aside"><p>Документ · версия {CONSENT_VERSION}</p></div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap otla-prose">
          <p>
            Платформа {CLUB.productName} предоставляет инструменты для организации и
            участия в любительских турнирах. Используя сервис, вы принимаете условия
            настоящего соглашения.
          </p>
          <h2>1. Аккаунт</h2>
          <p>
            Вы указываете достоверные данные. Организатор клуба может подтверждать
            профиль перед допуском к регистрации на турнир. Один человек — один
            основной аккаунт.
          </p>
          <h2>2. Турниры и взносы</h2>
          <p>
            Условия конкретного турнира (формат, взнос, регламент) публикуются на
            странице турнира. Оплата взноса, если требуется, производится способом,
            указанным организатором. Онлайн-эквайринг подключается отдельно.
          </p>
          <h2>3. Персональные данные</h2>
          <p>
            Обработка ПДн регулируется{" "}
            <Link href="/privacy">Политикой</Link>
            {" "}и отдельными{" "}
            <Link href="/consent">согласиями</Link>
            . Оператор: {OPERATOR.name}.
          </p>
          <h2>4. Ограничение ответственности</h2>
          <p>
            Платформа предоставляет программные средства. Организацию очных матчей,
            безопасность на площадке и расчёты взносов обеспечивает организатор клуба,
            если иное не оговорено отдельно.
          </p>
          <h2>5. Контакты</h2>
          <p>
            <Link href="/contacts">Контакты</Link>
            {" · "}
            <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
          </p>
        </div>
      </section>
    </>
  );
}
