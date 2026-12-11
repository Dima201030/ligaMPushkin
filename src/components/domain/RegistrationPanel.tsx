"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Clock, Users } from "lucide-react";
import type { Tournament } from "@/lib/types";
import { cancelRegistration, createRegistration } from "@/lib/api/tournaments";
import { cn, formatDateTime, plural, relativeDeadline } from "@/lib/utils";
import { CATEGORY_BY_SLUG } from "@/lib/domain";
import { StatusPill } from "@/components/ui/Badges";
import { SuccessBurst } from "@/components/motion/SuccessBurst";
import { Countdown } from "@/components/motion/Countdown";
import { Tip } from "@/components/tips/TipKit";
import { useToast } from "@/components/motion/Toast";
import { playUiTick } from "@/lib/polish/sounds";
import { readPolishPrefs } from "@/lib/polish/prefs";

export function RegistrationPanel({
  tournament,
  initiallyRegistered,
  initialStatus,
  isAuthenticated,
  isApproved,
  isEmailVerified,
  isProfileVerified,
}: {
  tournament: Tournament;
  initiallyRegistered: boolean;
  initialStatus?: string;
  isAuthenticated: boolean;
  isApproved: boolean;
  /** UI hint only — server returns 403 email_unverified if email not confirmed. */
  isEmailVerified: boolean;
  /** UI hint only — server returns 403 if profile verification ≠ approved. */
  isProfileVerified: boolean;
}) {
  const toast = useToast();
  const [registered, setRegistered] = useState(initiallyRegistered);
  const [status, setStatus] = useState(initialStatus);
  const isPairs = ["doubles", "mixed"].includes(tournament.type);
  const [lookingForPartner, setLookingForPartner] = useState(isPairs);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<"positive" | "warning">("positive");
  const [error, setError] = useState<string | null>(null);
  const [burst, setBurst] = useState(false);
  const [shake, setShake] = useState(false);

  const confirmed = tournament.participants.filter(
    (item) => item.status === "confirmed" || item.status === "pending",
  ).length;
  const free = Math.max(0, tournament.maxParticipants - confirmed);
  const isOpen = tournament.status === "registration_open";
  const isCompleted = tournament.status === "completed";
  const daysLeft = Math.ceil(
    (new Date(tournament.registrationClosesAt).getTime() - Date.now()) / 86_400_000,
  );
  const filledPercent = Math.min(100, Math.round((confirmed / Math.max(1, tournament.maxParticipants)) * 100));
  const spotsTone = free <= 0 ? "text-negative" : free <= 4 ? "text-warning" : "text-positive";
  const meterTone = free <= 0 ? "bg-negative" : free <= 4 ? "bg-warning" : "bg-positive";
  const deadlineTone =
    daysLeft < 0 ? "badge-neutral" : daysLeft <= 1 ? "badge-negative" : daysLeft <= 5 ? "badge-warning" : "badge-neutral";

  function fail(message: string) {
    setError(message);
    setShake(true);
    window.setTimeout(() => setShake(false), 480);
    if (readPolishPrefs().sounds) playUiTick("err");
  }

  async function register() {
    setBusy(true);
    setError(null);
    setNotice(null);
    // Optimistic: show pending success shell while request flies.
    setRegistered(true);
    setStatus("pending");
    const result = await createRegistration(tournament.slug, {
      lookingForPartner: isPairs ? lookingForPartner : false,
      clubSlug: tournament.clubSlug,
    });
    setBusy(false);
    if (!result.ok) {
      setRegistered(false);
      setStatus(undefined);
      fail(result.error);
      return;
    }
    setRegistered(true);
    setStatus(result.status);
    setBurst(true);
    if (readPolishPrefs().sounds) playUiTick("ok");
    const waitlisted = result.status === "waitlist";
    setNoticeTone(waitlisted ? "warning" : "positive");
    setNotice(
      waitlisted
        ? "Мест нет — вы добавлены в лист ожидания."
        : "Заявка принята. Место закреплено за вами.",
    );
    toast.push({
      tone: waitlisted ? "warning" : "positive",
      title: waitlisted ? "Вы в листе ожидания" : "Вы записаны на турнир",
      message: tournament.title,
      description: waitlisted
        ? "Мест на турнире нет. Мы сообщим, если место освободится."
        : "Заявка ушла организатору. Отменить запись можно на этой странице.",
    });
  }

  async function cancel() {
    setBusy(true);
    setError(null);
    setNotice(null);
    const previous = { registered, status };
    setRegistered(false);
    setStatus(undefined);
    const result = await cancelRegistration(tournament.slug, {
      clubSlug: tournament.clubSlug,
    });
    setBusy(false);
    if (!result.ok) {
      setRegistered(previous.registered);
      setStatus(previous.status);
      fail(result.error);
      return;
    }
    setNotice("Регистрация отменена. Место освобождено для другого игрока.");
    setNoticeTone("positive");
    toast.push({
      title: "Запись отменена",
      message: tournament.title,
      description: "Место вернулось в список свободных.",
    });
  }

  return (
    <aside className={`card p-5 md:p-6 ${shake ? "form-shake" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="eyebrow eyebrow-plain text-[0.65rem]">Участие</p>
        <StatusPill status={tournament.status} className="text-[0.58rem]" />
      </div>
      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-2xl font-extrabold tracking-tight text-navy">
            {tournament.entryFee ? `${tournament.entryFee.toLocaleString("ru-RU")} ₽` : "Бесплатно"}
          </p>
          <p className="mt-1 text-xs text-ink-muted">взнос за участие</p>
        </div>
        <div className="text-right">
          <p className={cn("text-2xl font-extrabold tracking-tight", spotsTone)}>{free}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {isPairs
              ? plural(free, "свободная пара", "свободные пары", "свободных пар")
              : plural(free, "свободное место", "свободных места", "свободных мест")}
          </p>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-hover" aria-hidden="true">
        <div className={cn("h-full rounded-full", meterTone)} style={{ width: `${filledPercent}%` }} />
      </div>
      {isOpen && free === 0 ? (
        <p className="mt-2 text-[0.68rem] font-medium text-warning">
          Свободных мест нет — новые заявки пойдут в лист ожидания.
        </p>
      ) : null}

      {isOpen ? (
        <div
          className="mt-5 border-l-2 pl-4"
          style={{ borderColor: CATEGORY_BY_SLUG[tournament.category]?.color ?? "var(--color-sky)" }}
        >
          <Countdown targetIso={tournament.startsAt} />
        </div>
      ) : null}

      <div className="mt-5 space-y-3 border-t border-divider pt-5 text-xs text-ink-muted">
        <p className="flex items-start gap-2">
          <Clock className="mt-0.5 size-3.5 shrink-0 text-ink-faint icon-bounce" aria-hidden="true" />
          <span>
            Дедлайн регистрации:{" "}
            <span className="font-semibold text-ink">{formatDateTime(tournament.registrationClosesAt)}</span>
            {isOpen && (
              <span className={cn("badge mt-1.5 text-[0.56rem]", deadlineTone)}>
                {relativeDeadline(tournament.registrationClosesAt)}
              </span>
            )}
          </span>
        </p>
        <p className="flex items-start gap-2">
          <Users className="mt-0.5 size-3.5 shrink-0 text-ink-faint icon-bounce" aria-hidden="true" />
          <span>
            Уже заявлено:{" "}
            <span className="font-semibold text-ink">
              {confirmed} из {tournament.maxParticipants}
            </span>{" "}
            {isPairs ? "пар" : "игроков"}
          </span>
        </p>
      </div>

      <div className="mt-5">
        {isCompleted ? (
          <div className="border-y border-line px-4 py-3.5 text-center text-[0.6rem] uppercase tracking-[0.14em] text-ink-muted">
            Турнир завершён. Результаты доступны ниже.
          </div>
        ) : registered ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 border border-positive/50 px-4 py-3 text-sm font-medium text-positive">
              <Check className="size-4" aria-hidden="true" />
              {status === "waitlist" ? "Вы в листе ожидания" : "Вы записаны на турнир"}
            </div>
            <SuccessBurst active={burst} label="Заявка отправлена" />
            <button type="button" className="btn btn-secondary w-full" onClick={cancel} disabled={busy}>
              Отменить регистрацию
            </button>
          </div>
        ) : !isAuthenticated ? (
          <div className="space-y-2">
            <Link href="/login" className="btn btn-accent w-full">
              Войти, чтобы записаться
            </Link>
            <p className="text-center text-[0.68rem] text-ink-muted">
              Нет аккаунта?{" "}
              <Link href="/register" className="font-semibold text-accent">
                Заявка на турнир
              </Link>
            </p>
          </div>
        ) : !isApproved ? (
          <div className="border border-warning/40 px-4 py-3 text-sm text-ink-soft">
            Запись откроется после подтверждения аккаунта организатором.
          </div>
        ) : !isEmailVerified ? (
          <div className="border border-warning/40 px-4 py-3 text-sm text-ink-soft">
            Подтвердите email по ссылке из письма — затем можно записаться на турнир.
          </div>
        ) : !isProfileVerified ? (
          <div className="border border-warning/40 px-4 py-3 text-sm text-ink-soft">
            Запись откроется после того, как организатор подтвердит ваши ФИО, дату рождения и уровень.
          </div>
        ) : (
          <div className="space-y-3">
            <Tip id="tournament-registration" title="Как проходит запись">
              Заявка сразу уходит организатору, а место закрепляется за вами. Отменить запись
              можно здесь же — до дедлайна регистрации.
            </Tip>
            {isPairs && isOpen && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-soft">
                <input
                  type="checkbox"
                  checked={lookingForPartner}
                  onChange={(event) => setLookingForPartner(event.target.checked)}
                  className="size-3.5 accent-[var(--color-ink)]"
                />
                Ищу партнёра
              </label>
            )}
            <button
              type="button"
              className="btn btn-accent w-full"
              onClick={register}
              disabled={!isOpen || busy || (isPairs && !lookingForPartner)}
            >
              {isOpen ? (busy ? "Отправка…" : "Записаться на турнир") : "Регистрация закрыта"}
            </button>
            {isPairs && isOpen && !lookingForPartner && (
              <p className="text-center text-[0.68rem] text-ink-muted">
                Для парного турнира отметьте «ищу партнёра» или дождитесь выбора партнёра в кабинете.
              </p>
            )}
          </div>
        )}
        {!isOpen && !isCompleted && (
          <p className="mt-2 text-center text-[0.68rem] text-ink-muted">
            {tournament.status === "registration_soon"
              ? "Регистрация откроется позже"
              : "Следите за обновлениями"}
          </p>
        )}
      </div>

      {notice && (
        <p
          role="status"
          className={cn(
            "mt-3 rounded-md border px-3 py-2 text-[0.7rem] leading-relaxed",
            noticeTone === "warning"
              ? "border-warning/40 bg-warning-soft text-warning"
              : "border-positive/40 bg-positive-soft text-positive",
          )}
        >
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-md border border-negative/40 px-3 py-2 text-[0.7rem] text-negative">
          {error}
        </p>
      )}
    </aside>
  );
}
