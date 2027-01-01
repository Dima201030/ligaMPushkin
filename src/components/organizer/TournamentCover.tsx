"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { deleteTournamentCover, uploadTournamentCover } from "@/lib/api/tournaments";
import { COVER_LIMITS, validateCoverFile } from "@/lib/club-limits";
import { COVER_STORAGE_KEY, LIVE_COVER, broadcastCover, readCoverMap, type CoverChange } from "@/lib/live-ui";

export function TournamentCover({
  tournamentId,
  coverUrl,
}: {
  tournamentId: string;
  coverUrl?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [current, setCurrent] = useState(coverUrl);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const apply = (change?: CoverChange | null) => {
      if (!change || change.tournamentId !== tournamentId) return;
      setCurrent(change.coverUrl ?? undefined);
    };
    const stored = readCoverMap()[tournamentId];
    if (stored) apply(stored);
    const onLive = (event: Event) => apply((event as CustomEvent<CoverChange>).detail);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== COVER_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as Record<string, CoverChange>;
        apply(parsed[tournamentId]);
      } catch {
        // Ignore a broken storage payload.
      }
    };
    window.addEventListener(LIVE_COVER, onLive);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(LIVE_COVER, onLive);
      window.removeEventListener("storage", onStorage);
    };
  }, [tournamentId]);

  async function handleFile(files: FileList | null) {
    const file = files?.[0];
    if (!file || busy) return;
    setError(null);
    setNotice(null);
    const localError = validateCoverFile(file);
    if (localError) {
      setError(localError);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setBusy(true);
    const result = await uploadTournamentCover(tournamentId, file);
    if (result.ok) {
      setCurrent(result.coverUrl);
      broadcastCover(tournamentId, result.coverUrl);
      setNotice("Обложка обновлена");
    } else {
      setError(result.error);
    }
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function remove() {
    if (removing || !current) return;
    setRemoving(true);
    setError(null);
    setNotice(null);
    const result = await deleteTournamentCover(tournamentId);
    if (result.ok) {
      setCurrent(undefined);
      broadcastCover(tournamentId, null);
      setNotice("Обложка удалена");
    } else {
      setError(result.error);
    }
    setRemoving(false);
  }

  return (
    <div>
      <div className="relative overflow-hidden border border-line bg-canvas-soft">
        {current ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current}
              alt=""
              className="block h-auto w-full object-contain"
            />
            <button
              type="button"
              onClick={remove}
              disabled={removing}
              className="mt-2 grid size-8 place-items-center border border-line text-ink transition-colors hover:bg-negative hover:text-white disabled:opacity-50"
              aria-label="Удалить обложку"
            >
              {removing ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-3.5" aria-hidden="true" />
              )}
            </button>
          </>
        ) : (
          <div className="flex aspect-[16/9] flex-col items-center justify-center gap-2 court-pattern-static text-ink-muted">
            <ImagePlus className="size-5" aria-hidden="true" />
            <span className="text-[0.62rem] uppercase tracking-[0.12em]">Нет обложки</span>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="btn btn-secondary btn-sm"
        >
          {busy ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="size-3.5" aria-hidden="true" />
          )}
          {current ? "Заменить" : "Загрузить"}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={COVER_LIMITS.accept}
        className="sr-only"
        onChange={(event) => handleFile(event.target.files)}
      />

      <p className="mt-3 text-[0.64rem] leading-relaxed text-ink-muted">
        Фото профиля турнира для списка и публичной страницы. Отдельно от галереи.
        JPEG, PNG или WebP, до 5 МБ.
      </p>
      {notice && (
        <p role="status" className="mt-2 border border-accent-line bg-accent-soft px-3 py-2 text-[0.68rem] text-accent-strong">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 border border-negative/40 px-3 py-2 text-[0.68rem] text-negative">
          {error}
        </p>
      )}
    </div>
  );
}
