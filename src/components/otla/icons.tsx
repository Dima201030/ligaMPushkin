export function OtlaMark({ className = "mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 64" aria-hidden="true">
      <defs>
        <linearGradient id="otlaBall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a48ff" />
          <stop offset=".55" stopColor="#2f7bff" />
          <stop offset="1" stopColor="#63e2ff" />
        </linearGradient>
        <linearGradient id="otlaStreak" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2a6bff" stopOpacity=".05" />
          <stop offset="1" stopColor="#4fd9ff" />
        </linearGradient>
      </defs>
      <path d="M14 17 L56 15.5 L50 22 L18 23 Z" fill="url(#otlaStreak)" opacity=".6" />
      <path d="M4 29.5 L63 26.5 L56 33.5 L9 35 Z" fill="url(#otlaStreak)" opacity=".9" />
      <path d="M15 42 L54 39 L48 45.5 L20 46.5 Z" fill="url(#otlaStreak)" opacity=".5" />
      <circle cx="84" cy="32" r="22" fill="url(#otlaBall)" />
      <path d="M68.5 17.5 C 82 23, 82 41, 68.5 46.5" fill="none" stroke="#071024" strokeWidth="4" strokeLinecap="round" />
      <path d="M99.5 17.5 C 86 23, 86 41, 99.5 46.5" fill="none" stroke="#071024" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function HeroBall() {
  return (
    <svg className="hero-ball" viewBox="0 0 80 80" aria-hidden="true">
      <defs>
        <linearGradient id="heroBallG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a48ff" />
          <stop offset=".5" stopColor="#2f7bff" />
          <stop offset="1" stopColor="#66e4ff" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="34" fill="url(#heroBallG)" />
      <path d="M18 22 C 39 30, 39 52, 18 60" fill="none" stroke="#050a17" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M62 22 C 41 30, 41 52, 62 60" fill="none" stroke="#050a17" strokeWidth="5.5" strokeLinecap="round" />
    </svg>
  );
}

export function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function TrendUp() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M12 19V5" />
      <path d="m6 11 6-6 6 6" />
    </svg>
  );
}

export function TrendDown() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </svg>
  );
}

export function TrendFlat() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M5 12h14" />
    </svg>
  );
}

export const MOCK_CLUB_PHOTOS = [
  "/otla/img/court-net.webp",
  "/otla/img/balls.webp",
  "/otla/img/net-duo.webp",
  "/otla/img/manyballs-duo.webp",
  "/otla/img/blur-duo.webp",
  "/otla/img/court-lines.webp",
] as const;

export function mockPhoto(index: number) {
  return MOCK_CLUB_PHOTOS[index % MOCK_CLUB_PHOTOS.length];
}
