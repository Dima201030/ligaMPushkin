"use client";

import { useEffect, useState } from "react";
import { OtlaImg } from "@/components/otla/OtlaImg";
import { COVER_STORAGE_KEY, LIVE_COVER, readCoverMap, type CoverChange } from "@/lib/live-ui";
import { userMediaSrc } from "@/lib/media";

export function TournamentLivePhoto({
  tournamentId,
  src,
  alt = "",
  className,
  fallback,
  plain = false,
}: {
  tournamentId: string;
  src?: string | null;
  alt?: string;
  className?: string;
  fallback?: string;
  plain?: boolean;
}) {
  const [current, setCurrent] = useState(src ?? "");

  useEffect(() => {
    setCurrent(src ?? "");
  }, [src]);

  useEffect(() => {
    const apply = (change?: CoverChange | null) => {
      if (!change || change.tournamentId !== tournamentId) return;
      setCurrent(userMediaSrc(change.coverUrl) ?? change.coverUrl ?? "");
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
        // Ignore a broken storage payload; the next upload will rewrite it.
      }
    };
    window.addEventListener(LIVE_COVER, onLive);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(LIVE_COVER, onLive);
      window.removeEventListener("storage", onStorage);
    };
  }, [tournamentId]);

  if (!current) {
    return fallback ? <OtlaImg src={fallback} alt={alt} className={className} /> : null;
  }
  if (plain) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={current} alt={alt} className={className} />;
  }
  return <OtlaImg src={current} alt={alt} className={className} fallback={fallback} />;
}
