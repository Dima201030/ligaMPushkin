"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, Check } from "lucide-react";
import { cn, formatDate, formatDateShort, formatDayMonth, formatRating } from "@/lib/utils";
import { REGISTRATION_STATUS_LABEL } from "@/lib/domain";
import type { CategorySlug, RegistrationStatus } from "@/lib/types";
import { CategoryText } from "@/components/ui/Badges";
import { PlayerMini } from "@/components/domain/PlayerMini";
import { cancelRegistration } from "@/lib/api/tournaments";
import { emitLive, LIVE_PROFILE } from "@/lib/live-ui";
import {
  logoutAccount,
  type NotificationPrefs,
  updateMyNotifications,
  updateMyPublicProfile,
} from "@/lib/api/auth";

export interface CabinetRegistration {
  id: string;
  slug: string;
  title: string;
  startsAt: string;
  status: RegistrationStatus;
  partner?: string;
  partnerCard?: {
    id: string;
    firstName: string;
    lastName: string;
    slug: string;
    category: CategorySlug;
  };
  fee: number;
}

const STATUS_TONE: Record<string, string> = {
  confirmed: "badge-positive",
  pending: "badge-warning",
  waitlist: "badge-neutral",
  cancelled: "badge-negative",
  rejected: "badge-negative",
};

export function MyRegistrations({ items }: { items: CabinetRegistration[] }) {
  const [cancelled, setCancelled] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function cancel(item: CabinetRegistration) {
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    const result = await cancelRegistration(item.slug);
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCancelled((current) => [...current, item.id]);
    setNotice(`Заявка на «${item.title}» отменена.`);
  }

  return (
    <div>
      <div className="divide-y divide-divider">
        {items.map((item) => {
          const isCancelled = cancelled.includes(item.id);
          const date = new Date(item.startsAt);
          return (
            <div key={item.id} className="grid grid-cols-[3rem_1fr] items-start gap-x-4 gap-y-3 px-4 py-4 sm:flex sm:flex-wrap sm:items-center sm:gap-4 md:px-5">
              <div className="row-span-2 grid size-12 shrink-0 place-items-center border border-line text-center sm:row-span-1">
                <span className="display text-base leading-none">{date.getDate()}</span>
                <span className="mt-1 text-[0.52rem] uppercase tracking-[0.12em] text-ink-muted">
                  {formatDayMonth(date).split(" ")[1].slice(0, 3)}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <Link
                  href={`/tournaments/${item.slug}`}
                  className="text-sm font-bold text-ink transition-colors hover:text-accent"
                >
                  {item.title}
                </Link>
                <p className="mt-1 text-[0.68rem] text-ink-muted">
                  {formatDate(date)} · {item.fee ? `взнос ${item.fee.toLocaleString("ru-RU")} ₽ с человека` : "бесплатно"}
                </p>
                {item.partnerCard ? (
                  <div className="mt-2">
                    <p className="mb-1 text-[0.58rem] uppercase tracking-[0.12em] text-ink-faint">Партнёр</p>
                    <PlayerMini player={item.partnerCard} />
                  </div>
                ) : item.partner ? (
                  <p className="mt-1 text-[0.68rem] text-ink-muted">пара: {item.partner}</p>
                ) : null}
              </div>

              <div className="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-auto sm:ml-auto">
                <span className={cn("badge", isCancelled ? "badge-negative" : STATUS_TONE[item.status])}>
                  {isCancelled ? "Отменена" : REGISTRATION_STATUS_LABEL[item.status]}
                </span>

                {!isCancelled && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-negative hover:bg-negative-soft hover:text-negative"
                    disabled={busyId === item.id}
                    onClick={() => cancel(item)}
                  >
                    {busyId === item.id ? "Отмена…" : "Отменить"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mx-4 mb-4 text-[0.7rem] text-negative md:mx-5">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mx-4 mb-4 flex items-start gap-2 rounded-md border border-positive/40 bg-positive-soft px-3 py-2 text-[0.7rem] leading-relaxed text-positive md:mx-5"
        >
          <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </p>
      )}
    </div>
  );
}

const NOTIFICATIONS: { id: keyof NotificationPrefs; label: string; hint: string }[] = [
  { id: "tournaments", label: "Новые турниры", hint: "Когда открывается регистрация" },
  { id: "reminders", label: "Напоминания о матчах", hint: "За 24 часа до игры" },
  { id: "results", label: "Результаты и рейтинг", hint: "После публикации результатов" },
  { id: "news", label: "Дайджест платформы", hint: "Раз в две недели" },
];

export function ProfileSettingsForm({
  email,
  firstName,
  lastName,
  phone,
  city,
  bio,
  favoriteClub,
  playingStyle,
  category,
  clubNames = [],
}: {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  bio: string;
  favoriteClub: string;
  playingStyle: string;
  category: CategorySlug;
  clubNames?: string[];
}) {
  const [cityValue, setCityValue] = useState(city);
  const [bioValue, setBioValue] = useState(bio);
  const [clubValue, setClubValue] = useState(favoriteClub);
  const [styleValue, setStyleValue] = useState(playingStyle);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    const result = await updateMyPublicProfile({
      city: cityValue,
      bio: bioValue,
      favoriteClub: clubValue,
      playingStyle: styleValue,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCityValue(result.profile.city);
    setBioValue(result.profile.bio);
    setClubValue(result.profile.favoriteClub);
    setStyleValue(result.profile.playingStyle);
    setNotice("Профиль сохранён. Публичные поля видны на карточке игрока.");
    emitLive(LIVE_PROFILE, {
      city: result.profile.city,
      bio: result.profile.bio,
    });
  }

  return (
    <form className="own-profile-form" onSubmit={onSave}>
      <h2 className="text-xl">Профиль</h2>
      <p className="text-sm text-ink-muted">
        Имя, категорию, email и телефон меняет организатор. Город, описание, любимый клуб и стиль игры можно обновить здесь.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Имя</span>
          <input className="field" value={firstName} disabled readOnly autoComplete="given-name" />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Фамилия</span>
          <input className="field" value={lastName} disabled readOnly autoComplete="family-name" />
        </label>
      </div>

      <label className="block text-sm">
        <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Email</span>
        <input className="field" value={email} disabled readOnly />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Телефон</span>
          <input className="field" value={phone} disabled readOnly autoComplete="tel" />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Город</span>
          <input
            className="field"
            value={cityValue}
            maxLength={80}
            autoComplete="address-level2"
            onChange={(event) => setCityValue(event.target.value)}
          />
        </label>
      </div>

      <label className="block text-sm">
        <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Категория</span>
        <span className="field flex items-center">
          <CategoryText category={category} dot publicNames />
        </span>
      </label>

      <label className="block text-sm">
        <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Любимый клуб</span>
        <input
          className="field"
          value={clubValue}
          maxLength={80}
          list="own-profile-clubs"
          onChange={(event) => setClubValue(event.target.value)}
        />
        {clubNames.length > 0 ? (
          <datalist id="own-profile-clubs">
            {clubNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        ) : null}
      </label>

      <label className="block text-sm">
        <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Стиль игры</span>
        <input
          className="field"
          value={styleValue}
          maxLength={120}
          placeholder="Например, активная игра с задней линии"
          onChange={(event) => setStyleValue(event.target.value)}
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1.5 block text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">О себе</span>
        <textarea
          className="field min-h-24"
          value={bioValue}
          maxLength={800}
          onChange={(event) => setBioValue(event.target.value)}
        />
      </label>

      <div className="own-profile-actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Сохраняем…" : "Сохранить"}
        </button>
      </div>
      {error ? <p role="alert" className="text-sm text-negative">{error}</p> : null}
      {notice ? <p role="status" className="text-sm text-ink-muted">{notice}</p> : null}

      <p className="text-xs text-ink-muted">
        Документы:{" "}
        <Link href="/privacy" className="text-accent hover:underline">
          политика ПДн
        </Link>
        ,{" "}
        <Link href="/consent" className="text-accent hover:underline">
          согласия
        </Link>
        .
      </p>
    </form>
  );
}

export function CabinetLogout() {
  const [busy, setBusy] = useState(false);

  return (
    <button
      className="btn"
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await logoutAccount().catch(() => undefined);
        window.location.href = "/";
      }}
    >
      {busy ? "Выходим…" : "Выйти"}
    </button>
  );
}

export function NotificationSettings({ initial }: { initial: NotificationPrefs }) {
  const [enabled, setEnabled] = useState<NotificationPrefs>(initial);
  const [busyKey, setBusyKey] = useState<keyof NotificationPrefs | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function toggle(id: keyof NotificationPrefs) {
    const next = !enabled[id];
    setBusyKey(id);
    setError(null);
    setNotice(null);
    const result = await updateMyNotifications({ [id]: next });
    setBusyKey(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEnabled(result.notifications);
    setNotice("Настройки уведомлений сохранены.");
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <Bell className="size-4 text-ink-muted" aria-hidden="true" />
        <p className="text-[0.6rem] uppercase tracking-[0.14em] text-ink-muted">Уведомления</p>
      </div>
      <ul className="mt-3">
        {NOTIFICATIONS.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 border-b border-divider py-2.5 last:border-b-0">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-ink">{item.label}</p>
              <p className="text-[0.64rem] text-ink-faint">{item.hint}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled[item.id]}
              aria-label={item.label}
              disabled={busyKey === item.id}
              onClick={() => void toggle(item.id)}
              className={cn(
                "relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-60",
                enabled[item.id] ? "bg-accent" : "bg-line-strong",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform",
                  enabled[item.id] ? "left-0.5 translate-x-4" : "left-0.5",
                )}
              />
            </button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="mt-2 text-[0.62rem] text-negative">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="mt-2 flex items-start gap-2 text-[0.62rem] leading-relaxed text-positive">
          <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </p>
      ) : (
        <p className="mt-2 text-[0.62rem] leading-relaxed text-ink-faint">
          Предпочтения сохраняются в профиле на сервере и действуют на всех устройствах.
        </p>
      )}
    </div>
  );
}

export function RatingHistoryTable({
  rows,
}: {
  rows: { id: string; match: string; date: string; delta: number; after: number; reason: string }[];
}) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="data-table">
          <thead>
            <tr>
              <th>Матч</th>
              <th>Дата</th>
              <th className="text-right">Изменение</th>
              <th className="text-right">Рейтинг</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <p className="font-semibold text-ink">{row.match}</p>
                  <p className="mt-0.5 text-[0.66rem] text-ink-muted">{row.reason}</p>
                </td>
                <td className="whitespace-nowrap text-ink-muted">{formatDateShort(row.date)}</td>
                <td className={cn("whitespace-nowrap text-right font-bold tabular-nums", row.delta >= 0 ? "text-positive" : "text-negative")}>
                  {row.delta > 0 ? "+" : ""}
                  {row.delta}
                </td>
                <td className="whitespace-nowrap text-right font-bold tabular-nums">{formatRating(row.after)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-divider md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex items-start justify-between gap-3 py-3.5">
            <div className="min-w-0">
              <p className="text-[0.9rem] font-medium text-ink">{row.match}</p>
              <p className="mt-1 text-[0.66rem] text-ink-muted">{row.reason}</p>
              <p className="mt-1.5 text-[0.62rem] uppercase tracking-[0.12em] text-ink-faint">
                {formatDateShort(row.date)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p
                className={cn(
                  "text-[0.95rem] font-bold tabular-nums",
                  row.delta >= 0 ? "text-positive" : "text-negative",
                )}
              >
                {row.delta > 0 ? "+" : ""}
                {row.delta}
              </p>
              <p className="mt-1 text-[0.72rem] tabular-nums text-ink-soft">{formatRating(row.after)}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
