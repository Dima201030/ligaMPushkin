"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { tabForOrganizerPath, tabIsOff } from "@/lib/admin-switches";
import { OrganizerNav, organizerCrumb } from "./OrganizerNav";
import { useSwitchLive } from "./OwnerSwitchProvider";
import { TabBlocked } from "./TabBlocked";

function formatToday() {
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Moscow",
  }).format(new Date());
}

export function OrganizerShell({
  children,
  organizerName,
  organizerEmail,
  capabilities,
  canEditCapabilities,
  clubCount,
  pendingApplications,
  liveMatches,
}: {
  children: React.ReactNode;
  organizerName: string;
  organizerEmail: string;
  capabilities: string[];
  canEditCapabilities: boolean;
  clubCount: number;
  pendingApplications: number;
  liveMatches: number;
}) {
  const pathname = usePathname();
  const live = useSwitchLive();
  const [open, setOpen] = useState(false);
  const crumb = organizerCrumb(pathname);
  const blocked = tabIsOff(live.disabledTabs, tabForOrganizerPath(pathname));

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className={`otla-admin adm-body${open ? "" : ""}`}>
      <div className={`adm${open ? " is-nav-open" : ""}`} id="adm">
        <OrganizerNav
          organizerName={organizerName}
          organizerEmail={organizerEmail}
          capabilities={capabilities}
          canEditCapabilities={canEditCapabilities}
          clubCount={clubCount}
          pendingApplications={pendingApplications}
          onNavigate={() => setOpen(false)}
        />
        <button className="adm-scrim" type="button" data-nav-close aria-label="Закрыть навигацию" onClick={() => setOpen(false)} />
        <div className="adm-main">
          <header className="adm-top print:hidden">
            <div className="adm-top-l">
              <button
                className="adm-burger"
                id="admBurger"
                type="button"
                aria-label="Открыть навигацию"
                aria-expanded={open}
                aria-controls="admSide"
                onClick={() => setOpen((value) => !value)}
              >
                <span />
                <span />
              </button>
              <div className="adm-crumb">
                <span>Кабинет организатора</span>
                <i>/</i>
                <b>{crumb}</b>
              </div>
            </div>
            <div className="adm-top-r">
              <span className="adm-date">{formatToday()}</span>
              {liveMatches > 0 ? (
                <a className="adm-livepill" href="/organizer/matches">
                  <i />
                  {liveMatches}{" "}
                  {liveMatches % 10 === 1 && liveMatches % 100 !== 11
                    ? "матч на корте"
                    : liveMatches % 10 >= 2 && liveMatches % 10 <= 4 && (liveMatches % 100 < 10 || liveMatches % 100 >= 20)
                      ? "матча на корте"
                      : "матчей на корте"}
                </a>
              ) : (
                <a className="adm-livepill is-done" href="/organizer/matches">
                  <i />
                  Нет матчей на корте
                </a>
              )}
              {pendingApplications > 0 ? (
                <a className="adm-bell" href="/organizer/applications" aria-label={`Заявки: ${pendingApplications} новых`}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                  </svg>
                  <em>{pendingApplications}</em>
                </a>
              ) : null}
            </div>
          </header>
          <main className="adm-content">{blocked ? <TabBlocked /> : children}</main>
        </div>
      </div>
    </div>
  );
}
