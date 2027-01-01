"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { OtlaMark } from "@/components/otla/icons";
import { tabForOrganizerPath } from "@/lib/admin-switches";
import { useSwitchLive } from "./OwnerSwitchProvider";
import { SeasonYear } from "@/components/SeasonYear";

type NavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  exact?: boolean;
  capability?: string | string[];
  editorOnly?: boolean;
};

const ICON = {
  overview: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  ),
  trophy: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  ),
  pulse: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  network: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
      <path d="M10 6.5h4a3 3 0 0 1 3 3V14" />
    </svg>
  ),
  panel: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="14" />
      <path d="M8 20h8" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  inbox: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 12h-6l-2 3h-4l-2-3H2" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  ),
  chart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" />
      <path d="M7 16v-5" />
      <path d="M12 16V8" />
      <path d="M17 16v-9" />
    </svg>
  ),
  pin: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  news: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
      <path d="M18 14h-8" />
      <path d="M15 18h-5" />
      <path d="M10 6h8v4h-8V6Z" />
    </svg>
  ),
  trend: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m22 7-8.5 8.5-5-5L2 17" />
      <path d="M16 7h6v6" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
    </svg>
  ),
  journal: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M3 6h.01" />
      <path d="M3 12h.01" />
      <path d="M3 18h.01" />
    </svg>
  ),
};

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Кабинет",
    items: [{ href: "/organizer", label: "Обзор", icon: ICON.overview, exact: true }],
  },
  {
    label: "Турниры",
    items: [
      { href: "/organizer/tournaments", label: "Турниры", icon: ICON.trophy, capability: "tournaments" },
      { href: "/organizer/matches", label: "Матчи и счёт", icon: ICON.pulse, capability: "scores" },
      { href: "/organizer/bracket", label: "Генератор сеток", icon: ICON.network, capability: "brackets" },
      { href: "/organizer/panel", label: "Панель", icon: ICON.panel, capability: ["scores", "tournaments"] },
    ],
  },
  {
    label: "Игроки",
    items: [
      { href: "/organizer/players", label: "Игроки", icon: ICON.users, capability: "players" },
      { href: "/organizer/applications", label: "Заявки игроков", icon: ICON.inbox, capability: "applications" },
      { href: "/organizer/ratings", label: "Рейтинг", icon: ICON.chart, capability: ["ratings", "club_content"] },
    ],
  },
  {
    label: "Клубы",
    items: [
      {
        href: "/organizer/clubs",
        label: "Клубы",
        icon: ICON.pin,
        capability: ["club_settings", "club_members", "create_club"],
      },
    ],
  },
  {
    label: "Контент",
    items: [{ href: "/organizer/content", label: "Контент", icon: ICON.news, capability: "club_content" }],
  },
  {
    label: "Администрирование",
    items: [
      { href: "/organizer/analytics", label: "Аналитика", icon: ICON.trend, capability: "analytics" },
      {
        href: "/organizer/admins",
        label: "Панель управления администраторами",
        icon: ICON.shield,
        editorOnly: true,
      },
      { href: "/organizer/audit", label: "Журнал действий", icon: ICON.journal, capability: "audit" },
    ],
  },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function capabilityAllowed(capabilities: string[], capability?: string | string[]): boolean {
  if (!capability) return true;
  const needed = Array.isArray(capability) ? capability : [capability];
  return needed.some((item) => capabilities.includes(item));
}

export function filterOrganizerGroups(capabilities: string[], canEditCapabilities: boolean) {
  return GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.editorOnly) return canEditCapabilities;
      if (item.href === "/organizer/players" && canEditCapabilities) return true;
      return capabilityAllowed(capabilities, item.capability);
    }),
  })).filter((group) => group.items.length > 0);
}

export function organizerCrumb(pathname: string): string {
  for (const group of GROUPS) {
    for (const item of group.items) {
      if (isActive(pathname, item.href, item.exact)) return item.label;
    }
  }
  if (pathname.startsWith("/organizer/tournaments/")) return "Турнир";
  return "Кабинет";
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] ?? "О";
  const b = parts[1]?.[0] ?? "";
  return (a + b).toUpperCase();
}

export function OrganizerNav({
  organizerName,
  organizerEmail,
  capabilities,
  canEditCapabilities,
  clubCount,
  pendingApplications,
  onNavigate,
}: {
  organizerName: string;
  organizerEmail: string;
  capabilities: string[];
  canEditCapabilities: boolean;
  clubCount: number;
  pendingApplications: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const live = useSwitchLive();
  const groups = filterOrganizerGroups(capabilities, canEditCapabilities)
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const tab = tabForOrganizerPath(item.href);
        return !tab || !live.disabledTabs.includes(tab);
      }),
    }))
    .filter((group) => group.items.length > 0);
  const roleLabel = canEditCapabilities
    ? "Права платформы"
    : capabilities.length
      ? "Доступ по тумблерам"
      : "Без доступа";
  const contour =
    clubCount > 0
      ? `${clubCount} ${clubCount === 1 ? "клуб" : clubCount < 5 ? "клуба" : "клубов"}`
      : "Платформа OTLA";

  return (
    <aside className="adm-side" id="admSide" aria-label="Навигация кабинета">
      <div className="adm-brand">
        <Link className="adm-logo" href="/organizer" aria-label="OTLA — кабинет организатора" onClick={onNavigate}>
          <OtlaMark />
          <span>OTLA</span>
        </Link>
        <span className="adm-brand-note">Кабинет организатора</span>
      </div>
      <div className="adm-ctx">
        <div>
          <span className="k">Сезон</span>
          <b><SeasonYear /></b>
        </div>
        <div>
          <span className="k">Контур</span>
          <b>{contour}</b>
        </div>
      </div>
      <nav className="adm-nav" aria-label="Разделы кабинета">
        {groups.map((group) => (
          <div className="adm-nav-group" key={group.label}>
            <div className="adm-nav-label">{group.label}</div>
            {group.items.map((item) => {
              const active = isActive(pathname, item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`adm-nav-link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.href === "/organizer/applications" && pendingApplications > 0 ? (
                    <em className="adm-count">{pendingApplications}</em>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="adm-side-foot">
        <div className="adm-user">
          <span className="adm-ava">{initials(organizerName)}</span>
          <span className="adm-user-t">
            <b>{organizerName}</b>
            <small>{roleLabel}</small>
          </span>
        </div>
        {canEditCapabilities ? (
          <Link className="adm-site-link" href="/organizer/switches" onClick={onNavigate}>
            Выключатели
          </Link>
        ) : null}
        <a className="adm-site-link" href="https://otla.space/">
          На публичный сайт
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17 17 7" />
            <path d="M8 7h9v9" />
          </svg>
        </a>
        <button
          className="adm-site-link"
          type="button"
          onClick={async () => {
            const { logoutAccount } = await import("@/lib/api/auth");
            await logoutAccount().catch(() => undefined);
            window.location.href = "/login";
          }}
        >
          Выйти
        </button>
        <span className="sr-only">{organizerEmail}</span>
      </div>
    </aside>
  );
}
