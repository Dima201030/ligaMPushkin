"use client";

import { usePathname } from "next/navigation";
import { Check } from "lucide-react";
import { CLUB } from "@/lib/domain";

export function AuthAside() {
  const pathname = usePathname();
  const isRegistration = pathname?.endsWith("/register") ?? false;

  return (
    <div className="relative hidden overflow-hidden bg-navy lg:block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={isRegistration ? "/images/auth/registration.jpg" : "/images/hero.jpg"}
        alt=""
        className="absolute inset-0 size-full object-cover"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-navy via-navy/55 to-navy/5"
        aria-hidden="true"
      />
      <div className="relative flex h-full flex-col justify-end p-12 text-white">
        <p className="eyebrow eyebrow-plain text-sky">{CLUB.productName}</p>
        <p className="mt-4 max-w-[20ch] font-display text-4xl font-semibold leading-tight">
          Турнир без ручных таблиц
        </p>
        <p className="mt-4 max-w-[40ch] text-sm leading-relaxed text-white/60">
          Заявки, сетки, расписание, счёт и рейтинг — в одном кабинете.
          Игроку достаточно записаться и следить за матчами.
        </p>
        <ul className="mt-8 grid gap-2.5 border-t border-white/15 pt-6 text-sm text-white/70">
          {[
            "Заявки с подтверждением и лист ожидания",
            "Сетки и автоматическое продвижение по кругам",
            "Elo и турнирные очки в одной таблице",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <Check className="mt-0.5 size-4 shrink-0 text-sky" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
