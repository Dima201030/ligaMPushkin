"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Building2,
  Home,
  Info,
  Mail,
  Menu,
  Newspaper,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { CLUB } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { LeagueBrand } from "@/components/ui/LeagueLogo";
import { SessionLinks } from "./SessionLinks";

const NAV = [
  { href: "/", label: "Главная", icon: Home, exact: true },
  { href: "/tournaments", label: "Турниры", icon: Trophy },
  { href: "/rating", label: "Рейтинг", icon: BarChart3 },
  { href: "/players", label: "Игроки", icon: Users },
  { href: "/clubs", label: "Клубы", icon: Building2 },
  { href: "/news", label: "Журнал", icon: Newspaper },
  { href: "/about", label: "Организаторам", icon: Info },
  { href: "/contacts", label: "Контакты", icon: Mail },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === "/";
  if (href === "/about") {
    return ["/about", "/rules"].some((path) => pathname.startsWith(path));
  }
  if (href === "/clubs") {
    return pathname.startsWith("/clubs") || pathname.startsWith("/club");
  }
  return pathname.startsWith(href);
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col">
      <div className="flex justify-center px-5 pb-8 pt-8">
        <LeagueBrand center variant="light" />
      </div>

      <nav className="flex-1 overflow-y-auto px-4" aria-label="Основная навигация">
        <ul className="space-y-1.5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-2xl px-4 py-3 text-[0.86rem] font-medium transition-all duration-200",
                    active
                      ? "bg-sky/15 text-sky shadow-[inset_0_0_0_1px_rgba(200,245,63,0.22)]"
                      : "text-white/62 hover:bg-white/[0.05] hover:text-white",
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[1.1rem] shrink-0",
                      active ? "text-sky" : "text-white/40",
                    )}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {item.label}
                  {active ? (
                    <span className="ml-auto size-1.5 rounded-full bg-sky" aria-hidden="true" />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-5 space-y-3 px-4 pb-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
          <SessionLinks stacked />
        </div>

        <div className="relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-[#070806] p-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/club/courts-aerial.webp"
            alt=""
            className="absolute inset-0 size-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070806] via-[#070806]/80 to-transparent" aria-hidden="true" />
          <div className="relative">
            <p className="text-[0.52rem] font-semibold uppercase tracking-[0.18em] text-sky">
              Сезон {CLUB.season}
            </p>
            <p className="mt-2 text-[0.95rem] font-semibold leading-snug text-white">
              Играйте. Развивайтесь. Побеждайте.
            </p>
            <Link href="/register" onClick={onNavigate} className="btn btn-primary btn-sm mt-4 w-full">
              Присоединиться
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-white/10 bg-[#0b0d0a] lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/10 bg-[#0b0d0a]/95 px-4 backdrop-blur-md lg:hidden">
        <LeagueBrand compact variant="light" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-white"
          aria-expanded={open}
          aria-controls="mobile-nav"
        >
          <Menu className="size-4" aria-hidden="true" />
          Меню
        </button>
      </header>

      {open && (
        <div id="mobile-nav" className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Меню сайта">
          <button
            type="button"
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            aria-label="Закрыть меню"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(320px,88vw)] flex-col bg-[#0b0d0a] shadow-modal">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 z-10 grid size-11 place-items-center rounded-full border border-white/15 text-white/80 transition-colors hover:border-white/35 hover:text-white"
              aria-label="Закрыть меню"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
