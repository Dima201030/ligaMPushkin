export const ADMIN_TABS = [
  { key: "overview", label: "Обзор", href: "/organizer" },
  { key: "tournaments", label: "Турниры", href: "/organizer/tournaments" },
  { key: "matches", label: "Матчи и счёт", href: "/organizer/matches" },
  { key: "bracket", label: "Генератор сеток", href: "/organizer/bracket" },
  { key: "panel", label: "Панель", href: "/organizer/panel" },
  { key: "players", label: "Игроки", href: "/organizer/players" },
  { key: "applications", label: "Заявки игроков", href: "/organizer/applications" },
  { key: "ratings", label: "Рейтинг", href: "/organizer/ratings" },
  { key: "clubs", label: "Клубы", href: "/organizer/clubs" },
  { key: "content", label: "Контент", href: "/organizer/content" },
  { key: "analytics", label: "Аналитика", href: "/organizer/analytics" },
  { key: "admins", label: "Панель управления администраторами", href: "/organizer/admins" },
  { key: "audit", label: "Журнал действий", href: "/organizer/audit" },
] as const;

export type AdminTabKey = (typeof ADMIN_TABS)[number]["key"];

export function tabForOrganizerPath(pathname: string): AdminTabKey | null {
  if (pathname === "/organizer/switches" || pathname.startsWith("/organizer/switches/")) return null;
  if (pathname === "/organizer" || pathname === "/organizer/about") return "overview";
  if (/^\/organizer\/tournaments\/[^/]+\/live(?:\/|$)/.test(pathname)) return "panel";
  if (pathname === "/organizer/tournaments" || pathname.startsWith("/organizer/tournaments/")) return "tournaments";
  if (pathname === "/organizer/matches" || pathname.startsWith("/organizer/matches/")) return "matches";
  if (pathname === "/organizer/bracket" || pathname.startsWith("/organizer/bracket/")) return "bracket";
  if (pathname === "/organizer/panel" || pathname.startsWith("/organizer/panel/")) return "panel";
  if (pathname === "/organizer/players" || pathname.startsWith("/organizer/players/") || pathname.startsWith("/organizer/identity")) {
    return "players";
  }
  if (pathname === "/organizer/applications" || pathname.startsWith("/organizer/applications/")) return "applications";
  if (pathname === "/organizer/ratings" || pathname.startsWith("/organizer/ratings/")) return "ratings";
  if (
    pathname === "/organizer/clubs" ||
    pathname.startsWith("/organizer/clubs/") ||
    pathname.startsWith("/organizer/members") ||
    pathname.startsWith("/organizer/settings")
  ) {
    return "clubs";
  }
  if (pathname === "/organizer/content" || pathname.startsWith("/organizer/content/")) return "content";
  if (pathname === "/organizer/analytics" || pathname.startsWith("/organizer/analytics/")) return "analytics";
  if (pathname === "/organizer/admins" || pathname.startsWith("/organizer/admins/")) return "admins";
  if (pathname === "/organizer/audit" || pathname.startsWith("/organizer/audit/")) return "audit";
  return null;
}

export function tabIsOff(disabledTabs: string[] | undefined, tab: AdminTabKey | null): boolean {
  if (!tab || !disabledTabs?.length) return false;
  return disabledTabs.includes(tab);
}
