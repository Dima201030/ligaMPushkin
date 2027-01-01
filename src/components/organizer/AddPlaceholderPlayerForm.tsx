"use client";

import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { createPlaceholderPlayer } from "@/lib/api/organizer-players";
import type { CategorySlug, Player } from "@/lib/types";
import { emitLive, LIVE_PLAYERS } from "@/lib/live-ui";
import { CATEGORIES } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/motion/Modal";

export function AddPlaceholderPlayerForm() {
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [level, setLevel] = useState<CategorySlug>("futures");
  const [phone, setPhone] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [okMessage, setOkMessage] = useState<string | null>(null);

  const nameError = useMemo(() => {
    if (!firstName.trim() || !lastName.trim()) return "Укажите имя и фамилию";
    return null;
  }, [firstName, lastName]);

  function openModal() {
    setOpen(true);
    setAttempted(false);
    setSubmitError(null);
    setOkMessage(null);
  }

  function closeModal() {
    if (busy) return;
    setOpen(false);
    setAttempted(false);
    setSubmitError(null);
    setOkMessage(null);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);
    setSubmitError(null);
    setOkMessage(null);
    if (nameError) return;

    setBusy(true);
    const addedName = `${lastName.trim()} ${firstName.trim()}`;
    const result = await createPlaceholderPlayer({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      level,
      phone: phone.trim() || undefined,
    });
    setBusy(false);

    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    setOkMessage(
      `${addedName} добавлен без аккаунта. Можно включать в турнир; когда человек зарегистрируется — объедините с заявкой.`,
    );
    setFirstName("");
    setLastName("");
    setPhone("");
    setAttempted(false);
    const raw = result.player;
    const id = typeof raw.id === "string" ? raw.id : "";
    if (id) {
      const player: Player = {
        id,
        slug: typeof raw.slug === "string" ? raw.slug : id,
        firstName: typeof raw.first_name === "string" ? raw.first_name : firstName.trim(),
        lastName: typeof raw.last_name === "string" ? raw.last_name : lastName.trim(),
        gender: "male",
        birthYear: 0,
        city: "",
        category: level,
        rating: typeof raw.rating === "number" ? raw.rating : 0,
        points: typeof raw.points === "number" ? raw.points : 0,
        wins: 0,
        losses: 0,
        tournamentsCount: 0,
        titlesCount: 0,
        bestRank: 0,
        trend: [],
        bio: "",
        favoriteClub: "",
        playingStyle: "",
        memberSince: "",
        status: "active",
        verificationStatus: "pending",
        phone: phone.trim() || undefined,
        isPlaceholder: true,
      };
      emitLive(LIVE_PLAYERS, player);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-primary btn-sm" onClick={openModal}>
        <UserPlus className="size-3.5" aria-hidden="true" />
        Добавить игрока
      </button>

      <Modal
        open={open}
        title="Добавить игрока"
        onClose={closeModal}
        cancelLabel=""
        className="modal-panel-wide"
      >
        <p className="text-[0.72rem] leading-relaxed text-ink-muted">
          Без email и пароля — заготовка для турнира и рейтинга. Позже свяжите с заявкой на
          регистрацию.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Имя</span>
              <input
                className={cn("field", attempted && !firstName.trim() && "border-negative")}
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                autoComplete="off"
                disabled={busy}
                required
                autoFocus
              />
            </label>
            <label className="block">
              <span className="field-label">Фамилия</span>
              <input
                className={cn("field", attempted && !lastName.trim() && "border-negative")}
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                autoComplete="off"
                disabled={busy}
                required
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Уровень</span>
              <select
                className="field"
                value={level}
                onChange={(event) => setLevel(event.target.value as CategorySlug)}
                disabled={busy}
              >
                {CATEGORIES.map((category) => (
                  <option
                    key={category.slug}
                    value={category.slug}
                    style={{ color: category.textColor ?? category.color }}
                  >
                    {category.name} — {category.note}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="field-label">Телефон (необязательно)</span>
              <input
                className="field"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                disabled={busy}
                placeholder="+7…"
              />
            </label>
          </div>

          {attempted && nameError ? <p className="text-sm text-negative">{nameError}</p> : null}

          {submitError ? (
            <p
              role="alert"
              className="flex items-start gap-2 border border-negative/30 bg-negative/5 px-3 py-2.5 text-[0.8rem] text-negative"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{submitError}</span>
            </p>
          ) : null}

          {okMessage ? (
            <p
              role="status"
              className="flex items-start gap-2 border border-positive/30 px-3 py-2.5 text-[0.78rem] leading-relaxed text-positive"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{okMessage}</span>
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <button type="button" className="btn btn-secondary btn-sm" onClick={closeModal} disabled={busy}>
              {okMessage ? "Закрыть" : "Отмена"}
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <UserPlus className="size-3.5" aria-hidden="true" />}
              {busy ? "Добавляем…" : "Добавить игрока"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
