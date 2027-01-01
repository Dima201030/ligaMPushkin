export const LIVE_PLAYERS = "otla-live-players";
export const LIVE_MEMBERS = "otla-live-members";
export const LIVE_RATINGS = "otla-live-ratings";
export const LIVE_CLUB = "otla-live-club";
export const LIVE_PROFILE = "otla-live-profile";
export const SWITCH_STORAGE_KEY = "otla-switches";
export const SWITCH_EVENT = "otla-switch-change";
export const LIVE_COVER = "otla-live-cover";
export const LIVE_GALLERY = "otla-live-gallery";
export const COVER_STORAGE_KEY = "otla-covers";
export const GALLERY_STORAGE_KEY = "otla-galleries";

export type CoverChange = {
  tournamentId: string;
  coverUrl: string | null;
  at: number;
};

export type GalleryChange = {
  tournamentId: string;
  images: { id: string; url: string; createdAt: string }[];
  at: number;
};

function readMap<T>(key: string): Record<string, T> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, T>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function readCoverMap() {
  return readMap<CoverChange>(COVER_STORAGE_KEY);
}

export function readGalleryMap() {
  return readMap<GalleryChange>(GALLERY_STORAGE_KEY);
}

export function broadcastCover(tournamentId: string, coverUrl: string | null) {
  const change: CoverChange = { tournamentId, coverUrl, at: Date.now() };
  emitLive(LIVE_COVER, change);
  try {
    const next = { ...readCoverMap(), [tournamentId]: change };
    localStorage.setItem(COVER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode can block storage; the current tab still updates from memory.
  }
}

export function broadcastGallery(tournamentId: string, images: GalleryChange["images"]) {
  const change: GalleryChange = { tournamentId, images, at: Date.now() };
  emitLive(LIVE_GALLERY, change);
  try {
    const next = { ...readGalleryMap(), [tournamentId]: change };
    localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode can block storage; the current tab still updates from memory.
  }
}

export type SwitchChangeDetail = {
  kind: string;
  key: string;
  enabled: boolean;
};

export function emitLive(name: string, detail?: unknown) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function broadcastSwitchChange(detail?: SwitchChangeDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(SWITCH_EVENT, { detail }));
  try {
    localStorage.setItem(SWITCH_STORAGE_KEY, JSON.stringify({ at: Date.now(), detail: detail ?? null }));
  } catch {
    // Private mode can block storage; the current tab still updates from memory.
  }
}
