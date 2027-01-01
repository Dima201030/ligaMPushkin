"use client";

import { useEffect, useState } from "react";
import { TournamentLivePhoto } from "@/components/TournamentLivePhoto";
import { COVER_STORAGE_KEY, LIVE_COVER, readCoverMap, type CoverChange } from "@/lib/live-ui";
import { userMediaSrc } from "@/lib/media";

export function TournamentLiveCover({
  tournamentId,
  coverUrl,
  venue,
  surface,
}: {
  tournamentId: string;
  coverUrl?: string | null;
  venue: string;
  surface: string;
}) {
  const [current, setCurrent] = useState(userMediaSrc(coverUrl) ?? "");

  useEffect(() => {
    setCurrent(userMediaSrc(coverUrl) ?? "");
  }, [coverUrl]);

  useEffect(() => {
    const apply = (change?: CoverChange | null) => {
      if (!change || change.tournamentId !== tournamentId) return;
      setCurrent(userMediaSrc(change.coverUrl) ?? "");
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

  return (
    <figure className={current ? "otla-cover is-upload" : "otla-cover is-empty"}>
      {current ? <TournamentLivePhoto tournamentId={tournamentId} src={current} alt="" /> : null}
      <figcaption>
        <b>{venue}</b>
        <span>{surface}</span>
      </figcaption>
    </figure>
  );
}
