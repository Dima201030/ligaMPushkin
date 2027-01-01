"use client";

import { useEffect, useMemo, useState } from "react";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";
import { AlertCircle, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  createOrganizerCourt,
  deleteOrganizerCourt,
  updateOrganizerCourt,
  type ClubCourt,
} from "@/lib/api/club-courts";
import { SURFACES, SURFACE_LABEL } from "@/lib/domain";
import type { Surface } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SurfaceBadge } from "@/components/ui/Badges";
import { MiniLabel, Panel } from "./OrganizerUI";

type Draft = {
  name: string;
  surface: Surface;
  sortOrder: string;
};

const emptyDraft = (): Draft => ({
  name: "",
  surface: "hard",
  sortOrder: "0",
});

function draftFromCourt(court: ClubCourt): Draft {
  return {
    name: court.name,
    surface: court.surface,
    sortOrder: String(court.sortOrder),
  };
}

function validateDraft(draft: Draft): { name?: string; sortOrder?: string } {
  const errors: { name?: string; sortOrder?: string } = {};
  const name = draft.name.trim();
  if (!name) errors.name = "Укажите название корта";
  else if (name.length > 80) errors.name = "Максимум 80 символов";
  const sort = Number(draft.sortOrder);
  if (!Number.isFinite(sort) || sort < 0 || sort > 1000 || !Number.isInteger(sort)) {
    errors.sortOrder = "Порядок: целое число от 0 до 1000";
  }
  return errors;
}

export function ClubCourtsPanel({
  clubSlug,
  courts,
}: {
  clubSlug: string;
  courts: ClubCourt[];
}) {
  const [rows, setRows] = useState(courts);
  const [creating, setCreating] = useState(false);
  const [createDraft, setCreateDraft] = useState<Draft>(emptyDraft);
  const [editId, setEditId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Draft>(emptyDraft());
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMessage, setOkMessage] = useState<string | null>(null);

  useEffect(() => {
    setRows(courts);
  }, [courts]);

  const createErrors = useMemo(() => validateDraft(createDraft), [createDraft]);
  const editErrors = useMemo(() => validateDraft(editDraft), [editDraft]);

  function resetMessages() {
    setError(null);
    setOkMessage(null);
  }

  async function submitCreate(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);
    resetMessages();
    if (Object.keys(createErrors).length > 0) return;

    setBusy(true);
    const result = await createOrganizerCourt({
      name: createDraft.name.trim(),
      surface: createDraft.surface,
      sortOrder: Number(createDraft.sortOrder),
      clubSlug,
    });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setOkMessage(`Корт «${result.court.name}» добавлен`);
    setCreateDraft(emptyDraft());
    setCreating(false);
    setAttempted(false);
    setRows((current) => [...current, result.court].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "ru")));
  }

  async function submitEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editId) return;
    setAttempted(true);
    resetMessages();
    if (Object.keys(editErrors).length > 0) return;

    setBusy(true);
    const result = await updateOrganizerCourt({
      id: editId,
      name: editDraft.name.trim(),
      surface: editDraft.surface,
      sortOrder: Number(editDraft.sortOrder),
      clubSlug,
    });
    setBusy(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    setOkMessage(`Корт «${result.court.name}» сохранён`);
    setEditId(null);
    setAttempted(false);
    setRows((current) =>
      current
        .map((item) => (item.id === result.court.id ? result.court : item))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "ru")),
    );
  }

  async function removeCourt(court: ClubCourt) {
    resetMessages();
    if (!window.confirm(`Удалить корт «${court.name}»?`)) return;
    setBusy(true);
    const result = await deleteOrganizerCourt({ id: court.id, clubSlug });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOkMessage(`Корт «${court.name}» удалён`);
    if (editId === court.id) setEditId(null);
    setRows((current) => current.filter((item) => item.id !== court.id));
  }

  return (
    <Panel
      title="Корты"
      description="У каждого корта своё покрытие. Список доступен в настройках клуба и на публичной странице."
    >
      <div className="space-y-5 py-2">
        {rows.length === 0 && !creating ? (
          <p className="py-4 text-sm text-ink-muted">Кортов пока нет — добавьте первый.</p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {rows.map((court) => (
              <Switchable kind="court" itemKey={court.id} key={court.id}>
              <li className="py-4">
                {editId === court.id ? (
                  <form onSubmit={submitEdit} className="grid max-w-xl gap-3 sm:grid-cols-2" noValidate>
                    <label className="block sm:col-span-2">
                      <span className="field-label">Название</span>
                      <input
                        className={cn("field", attempted && editErrors.name && "border-negative")}
                        value={editDraft.name}
                        onChange={(event) => setEditDraft((prev) => ({ ...prev, name: event.target.value }))}
                        maxLength={80}
                        disabled={busy}
                        required
                      />
                      {attempted && editErrors.name ? (
                        <p className="mt-1.5 text-[0.7rem] text-negative">{editErrors.name}</p>
                      ) : null}
                    </label>
                    <label className="block">
                      <span className="field-label">Покрытие</span>
                      <select
                        className="field"
                        value={editDraft.surface}
                        onChange={(event) =>
                          setEditDraft((prev) => ({ ...prev, surface: event.target.value as Surface }))
                        }
                        disabled={busy}
                      >
                        {SURFACES.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="field-label">Порядок</span>
                      <input
                        className={cn("field", attempted && editErrors.sortOrder && "border-negative")}
                        type="number"
                        min={0}
                        max={1000}
                        value={editDraft.sortOrder}
                        onChange={(event) =>
                          setEditDraft((prev) => ({ ...prev, sortOrder: event.target.value }))
                        }
                        disabled={busy}
                      />
                      {attempted && editErrors.sortOrder ? (
                        <p className="mt-1.5 text-[0.7rem] text-negative">{editErrors.sortOrder}</p>
                      ) : null}
                    </label>
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                        {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : null}
                        Сохранить
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={busy}
                        onClick={() => {
                          setEditId(null);
                          setAttempted(false);
                        }}
                      >
                        <X className="size-3.5" aria-hidden="true" />
                        Отмена
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[0.95rem] font-medium text-ink">{court.name}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.68rem] uppercase tracking-[0.14em] text-ink-muted">
                        <SurfaceBadge surface={court.surface} />
                        <span>порядок {court.sortOrder}</span>
                        <span className="sr-only">{SURFACE_LABEL[court.surface]}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busy || creating}
                        onClick={() => {
                          resetMessages();
                          setCreating(false);
                          setEditId(court.id);
                          setEditDraft(draftFromCourt(court));
                          setAttempted(false);
                        }}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Изменить
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-negative"
                        disabled={busy}
                        onClick={() => removeCourt(court)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Удалить
                      </button>
                      <OwnerElementSwitch kind="court" itemKey={court.id} label={court.name} />
                    </div>
                  </div>
                )}
              </li>
              </Switchable>
            ))}
          </ul>
        )}

        {creating ? (
          <form onSubmit={submitCreate} className="grid max-w-xl gap-3 border border-line p-4 sm:grid-cols-2" noValidate>
            <label className="block sm:col-span-2">
              <span className="field-label">Название</span>
              <input
                className={cn("field", attempted && createErrors.name && "border-negative")}
                value={createDraft.name}
                onChange={(event) => setCreateDraft((prev) => ({ ...prev, name: event.target.value }))}
                maxLength={80}
                placeholder="Корт 1"
                disabled={busy}
                required
              />
              {attempted && createErrors.name ? (
                <p className="mt-1.5 text-[0.7rem] text-negative">{createErrors.name}</p>
              ) : null}
            </label>
            <label className="block">
              <span className="field-label">Покрытие</span>
              <select
                className="field"
                value={createDraft.surface}
                onChange={(event) =>
                  setCreateDraft((prev) => ({ ...prev, surface: event.target.value as Surface }))
                }
                disabled={busy}
              >
                {SURFACES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="field-label">Порядок</span>
              <input
                className={cn("field", attempted && createErrors.sortOrder && "border-negative")}
                type="number"
                min={0}
                max={1000}
                value={createDraft.sortOrder}
                onChange={(event) => setCreateDraft((prev) => ({ ...prev, sortOrder: event.target.value }))}
                disabled={busy}
              />
              {attempted && createErrors.sortOrder ? (
                <p className="mt-1.5 text-[0.7rem] text-negative">{createErrors.sortOrder}</p>
              ) : null}
            </label>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : null}
                Добавить
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() => {
                  setCreating(false);
                  setCreateDraft(emptyDraft());
                  setAttempted(false);
                }}
              >
                Отмена
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busy || Boolean(editId)}
              onClick={() => {
                resetMessages();
                setEditId(null);
                setCreating(true);
                setCreateDraft(emptyDraft());
                setAttempted(false);
              }}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Добавить корт
            </button>
            <MiniLabel>До 64 кортов, покрытия могут отличаться</MiniLabel>
          </div>
        )}

        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 border border-negative/30 bg-negative/5 px-3 py-2.5 text-[0.78rem] text-negative"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        ) : null}
        {okMessage ? (
          <p role="status" className="text-[0.78rem] text-positive">
            {okMessage}
          </p>
        ) : null}
      </div>
    </Panel>
  );
}
