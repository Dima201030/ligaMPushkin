"use client";

import { useEffect } from "react";
import { apiPath, parseJson } from "@/lib/api/client";
import { broadcastCover, broadcastGallery } from "@/lib/live-ui";
import { resolveCoverUrl, userMediaSrc } from "@/lib/media";

type MediaPayload = {
  tournaments?: {
    id: string;
    cover_url?: string | null;
    images?: { id: string; url: string; created_at: string }[];
  }[];
};

function coverKey(url?: string | null) {
  return userMediaSrc(url) ?? null;
}

function galleryKey(images: { id: string; url: string }[]) {
  return images.map((image) => `${image.id}:${image.url}`).join("|");
}

export function TournamentMediaSync() {
  useEffect(() => {
    let stopped = false;
    let timer = 0;
    const seenCover = new Map<string, string | null>();
    const seenGallery = new Map<string, string>();

    const pull = async () => {
      try {
        const response = await fetch(apiPath("/tournaments/media"), { cache: "no-store", credentials: "include" });
        const data = await parseJson<MediaPayload>(response);
        if (!response.ok || !data?.tournaments || stopped) return;
        for (const item of data.tournaments) {
          const nextCover = coverKey(item.cover_url);
          if (!seenCover.has(item.id) || seenCover.get(item.id) !== nextCover) {
            const first = !seenCover.has(item.id);
            seenCover.set(item.id, nextCover);
            if (!first || nextCover) broadcastCover(item.id, nextCover);
          }
          const nextImages = (item.images ?? []).map((image) => ({
            id: image.id,
            url: resolveCoverUrl(image.url),
            createdAt: image.created_at,
          }));
          const nextKey = galleryKey(nextImages);
          if (!seenGallery.has(item.id) || seenGallery.get(item.id) !== nextKey) {
            const first = !seenGallery.has(item.id);
            seenGallery.set(item.id, nextKey);
            if (!first || nextImages.length > 0) broadcastGallery(item.id, nextImages);
          }
        }
      } catch {
        // A failed poll leaves the last known photo on screen.
      }
    };

    const schedule = () => {
      timer = window.setTimeout(async () => {
        if (document.visibilityState === "visible") await pull();
        if (!stopped) schedule();
      }, 1500);
    };

    void pull();
    schedule();
    const onVisible = () => {
      if (document.visibilityState === "visible") void pull();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  return null;
}
