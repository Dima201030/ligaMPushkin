"use client";

import { useEffect, useState } from "react";
import { OtlaImg } from "@/components/otla/OtlaImg";
import type { TournamentImage } from "@/lib/types";
import { GALLERY_STORAGE_KEY, LIVE_GALLERY, readGalleryMap, type GalleryChange } from "@/lib/live-ui";
import { userMediaSrc } from "@/lib/media";

export function TournamentPublicGallery({
  tournamentId,
  images,
}: {
  tournamentId: string;
  images: TournamentImage[];
}) {
  const [items, setItems] = useState(images);

  useEffect(() => {
    setItems(images);
  }, [images]);

  useEffect(() => {
    const apply = (change?: GalleryChange | null) => {
      if (!change || change.tournamentId !== tournamentId) return;
      setItems(change.images);
    };
    const stored = readGalleryMap()[tournamentId];
    if (stored) apply(stored);
    const onLive = (event: Event) => apply((event as CustomEvent<GalleryChange>).detail);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== GALLERY_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as Record<string, GalleryChange>;
        apply(parsed[tournamentId]);
      } catch {
        // Ignore a broken storage payload.
      }
    };
    window.addEventListener(LIVE_GALLERY, onLive);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(LIVE_GALLERY, onLive);
      window.removeEventListener("storage", onStorage);
    };
  }, [tournamentId]);

  const visible = items.filter((image) => userMediaSrc(image.url));
  if (visible.length === 0) return null;
  return (
    <div className="otla-panel">
      <h2 className="pblock-title">Галерея</h2>
      <div className="otla-gallery is-upload">
        {visible.map((image) => (
          <span key={image.id} data-switch={`tournament_image:${image.id}`}>
            <OtlaImg src={userMediaSrc(image.url)} alt="" />
          </span>
        ))}
      </div>
    </div>
  );
}
