"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import type { Tournament } from "@/lib/types";
import {
  cancelRegistration,
  createRegistration,
  tournamentOccupiedCount,
  tournamentWaitlistCount,
} from "@/lib/api/tournaments";
import { fetchPlayers } from "@/lib/api/players";
import { cn, formatDateTime, plural, relativeDeadline } from "@/lib/utils";
import { CATEGORY_BY_SLUG, entryFeeForUnit, entryFeeUnitLabel } from "@/lib/domain";
import { StatusPill } from "@/components/ui/Badges";
import { SuccessBurst } from "@/components/motion/SuccessBurst";
import { Countdown } from "@/components/motion/Countdown";
import { Tip } from "@/components/tips/TipKit";
import { useToast } from "@/components/motion/Toast";
import { playUiTick } from "@/lib/polish/sounds";
import { readPolishPrefs } from "@/lib/polish/prefs";

type PartnerMode = "partner" | "looking";

export function RegistrationPanel({
  tournament,
  initiallyRegistered,
  initialStatus,
  isAuthenticated,
  isApproved,
  isEmailVerified,
  isProfileVerified,
  currentPlayerId,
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
  currentPlayerId?: string;
}) {
  const toast = useToast();
  const router = useRouter();
  const [registered, setRegistered] = useState(initiallyRegistered);
  const [status, setStatus] = useState(initialStatus);
  const isPairs = ["doubles", "mixed"].includes(tournament.type);
  const [pairMode, setPairMode] = useState<PartnerMode>("partner");
  const [partnerQuery, setPartnerQuery] = useState("");
  const [partnerId, setPartnerId] = useState("");
  const [partnerOptions, setPartnerOptions] = useState<
    Array<{ id: string; firstName: string; lastName: string; category: string }>
  >([]);
  const [partnersLoading, setPartnersLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<"positive" | "warning">("positive");
  const [error, setError] = useState<string | null>(null);
  const [burst, setBurst] = useState(false);
  const [shake, setShake] = useState(false);

  const confirmed = tournamentOccupiedCount(tournament);
  const free = Math.max(0, tournament.maxParticipants - confirmed);
  const waitlist = tournamentWaitlistCount(tournament);
  const isOpen = tournament.status === "registration_open";
  const isCompleted = tournament.status === "completed";
  const filledPercent = Math.min(100, Math.round((confirmed / Math.max(1, tournament.maxParticipants)) * 100));

  const canSubmitPair = !isPairs || pairMode === "looking" || Boolean(partnerId);

  const filteredPartners = useMemo(() => {
    return partnerOptions.filter((player) => player.id !== currentPlayerId);
  }, [currentPlayerId, partnerOptions]);

  useEffect(() => {
    if (!isPairs || !isOpen || !isAuthenticated || pairMode !== "partner") return;
    const needle = partnerQuery.trim();
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setPartnersLoading(true);
      void fetchPlayers({ query: needle || undefined, limit: 40 })
        .then((rows) => {
          if (cancelled) return;
          setPartnerOptions(
            rows.map((row) => ({
              id: row.id,
              firstName: row.firstName,
              lastName: row.lastName,
              category: row.category,
            })),
          );
        })
        .catch(() => {
          if (!cancelled) setPartnerOptions([]);
        })
        .finally(() => {
          if (!cancelled) setPartnersLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isAuthenticated, isOpen, isPairs, pairMode, partnerQuery]);

  function fail(message: string) {
    setError(message);
    setShake(true);
    window.setTimeout(() => setShake(false), 480);
    if (readPolishPrefs().sounds) playUiTick("err");
  }

  async function register() {
    if (isPairs && !canSubmitPair) {
      fail("Выберите партнёра или отметьте «ищу партнёра».");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    // Optimistic: show pending success shell while request flies.
    setRegistered(true);
    setStatus("pending");
    const result = await createRegistration(tournament.slug, {
      lookingForPartner: isPairs ? pairMode === "looking" : false,
      partnerId: isPairs && pairMode === "partner" ? partnerId : undefined,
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
        : pairMode === "looking"
          ? "Заявка принята. Организатор сведёт вас с партнёром."
          : "Пара записана. Место закреплено за вами.",
    );
    toast.push({
      tone: waitlisted ? "warning" : "positive",
      title: waitlisted ? "Вы в листе ожидания" : isPairs ? "Пара записана" : "Вы записаны на турнир",
      message: tournament.title,
      description: waitlisted
        ? "Мест на турнире нет. Мы сообщим, если место освободится."
        : isPairs && pairMode === "looking"
          ? "Вы в пуле «ищу партнёра». Организатор соберёт пару до жеребьёвки."
          : "Заявка ушла организатору. Отменить запись можно на этой странице.",
    });
    router.refresh();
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
    router.refresh();
  }

  const capacityWord = isPairs
    ? plural(tournament.maxParticipants, "пара", "пары", "пар")
    : plural(tournament.maxParticipants, "игрок", "игрока", "игроков");

  return (
    <aside className={`otla-panel otla-reg ${shake ? "form-shake" : ""}`}>
      <div className="otla-reg-head">
        <p className="eyebrow eyebrow--plain">Участие</p>
        <StatusPill status={tournament.status} />
      </div>
      <div className="otla-reg-stats">
        <div>
          <p className="otla-reg-value">
            {tournament.entryFee ? `${tournament.entryFee.toLocaleString("ru-RU")} ₽` : "Бесплатно"}
          </p>
          <p className="otla-reg-note">
            {isPairs
              ? `взнос ${entryFeeUnitLabel(tournament.type)}, пара — ${entryFeeForUnit(tournament.entryFee, tournament.type).toLocaleString("ru-RU")} ₽`
              : `взнос ${entryFeeUnitLabel(tournament.type)}`}
          </p>
        </div>
        {isCompleted ? null : (
          <div>
            <p className="otla-reg-value">{free}</p>
            <p className="otla-reg-note">
              {isPairs
                ? plural(free, "свободная пара", "свободные пары", "свободных пар")
                : plural(free, "свободное место", "свободных места", "свободных мест")}
            </p>
          </div>
        )}
      </div>

      {isCompleted ? null : (
        <div className="otla-reg-meter" aria-hidden="true">
          <i style={{ width: `${filledPercent}%` }} />
        </div>
      )}
      {isOpen && free === 0 ? (
        <p className="otla-reg-note">
          Свободных мест нет — новые заявки пойдут в лист ожидания.
        </p>
      ) : null}
      {!isCompleted && waitlist > 0 ? (
        <p className="otla-reg-note">
          Лист ожидания: {waitlist}
        </p>
      ) : null}
      {tournament.status === "registration_soon" ? (
        <p className="otla-reg-note">
          Открытие регистрации: {formatDateTime(tournament.registrationOpensAt)}
        </p>
      ) : null}

      {isOpen ? (
        <div
          className="border-l-2 pl-4"
          style={{ borderColor: CATEGORY_BY_SLUG[tournament.category]?.color ?? "var(--cyan)" }}
        >
          <Countdown targetIso={tournament.startsAt} />
        </div>
      ) : null}

      {isCompleted ? null : (
        <div className="otla-reg-meta">
          <p>
            Дедлайн регистрации: <b>{formatDateTime(tournament.registrationClosesAt)}</b>
            {isOpen ? <> · {relativeDeadline(tournament.registrationClosesAt)}</> : null}
          </p>
          <p>
            Уже заявлено:{" "}
            <b>
              {confirmed} из {tournament.maxParticipants}
            </b>{" "}
            {capacityWord}
          </p>
        </div>
      )}

      <div>
        {isCompleted ? (
          <p className="otla-reg-status">Турнир завершён. Результаты доступны ниже.</p>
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
              {isPairs
                ? "Парный турнир считает вместимость в парах. Выберите партнёра сразу или встаньте в пул «ищу партнёра» — организатор сведёт вас до жеребьёвки."
                : "Заявка сразу уходит организатору, а место закрепляется за вами. Отменить запись можно здесь же — до дедлайна регистрации."}
            </Tip>
            {isPairs && isOpen ? (
              <div className="space-y-3 border border-line px-3 py-3">
                <p className="text-[0.6rem] uppercase tracking-[0.14em] text-ink-muted">Пара</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={cn("btn btn-sm", pairMode === "partner" ? "btn-primary" : "btn-secondary")}
                    onClick={() => setPairMode("partner")}
                  >
                    С партнёром
                  </button>
                  <button
                    type="button"
                    className={cn("btn btn-sm", pairMode === "looking" ? "btn-primary" : "btn-secondary")}
                    onClick={() => {
                      setPairMode("looking");
                      setPartnerId("");
                    }}
                  >
                    Ищу партнёра
                  </button>
                </div>
                {pairMode === "partner" ? (
                  <div className="space-y-2">
                    <label className="block">
                      <span className="field-label">Найти партнёра</span>
                      <input
                        className="field min-h-[36px] text-xs"
                        placeholder="Фамилия или имя"
                        value={partnerQuery}
                        onChange={(event) => setPartnerQuery(event.target.value)}
                        disabled={busy}
                      />
                    </label>
                    <label className="block">
                      <span className="sr-only">Партнёр</span>
                      <select
                        className="field min-h-[40px] text-sm"
                        value={partnerId}
                        onChange={(event) => setPartnerId(event.target.value)}
                        disabled={busy || partnersLoading}
                        required
                      >
                        <option value="">
                          {partnersLoading ? "Загрузка…" : "Выберите партнёра"}
                        </option>
                        {filteredPartners.map((player) => (
                          <option key={player.id} value={player.id}>
                            {player.lastName} {player.firstName} · {player.category}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="text-[0.64rem] leading-relaxed text-ink-muted">
                      Партнёр должен быть подтверждённым игроком. Отдельная заявка ему не нужна.
                    </p>
                  </div>
                ) : (
                  <p className="text-[0.64rem] leading-relaxed text-ink-muted">
                    Вы попадёте в пул без пары. Организатор соберёт пару вручную — без партнёра в сетку не попасть.
                  </p>
                )}
              </div>
            ) : null}
            <button
              type="button"
              className="btn btn-accent w-full"
              onClick={register}
              disabled={!isOpen || busy || !canSubmitPair}
            >
              {isOpen
                ? busy
                  ? "Отправка…"
                  : isPairs
                    ? pairMode === "looking"
                      ? "Записаться без партнёра"
                      : "Записать пару"
                    : "Записаться на турнир"
                : "Регистрация закрыта"}
            </button>
          </div>
        )}
        {!isOpen && !isCompleted && (
          <p className="mt-2 text-center text-[0.68rem] text-ink-muted">
            {tournament.status === "registration_soon"
              ? `Регистрация откроется ${formatDateTime(tournament.registrationOpensAt)}`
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
