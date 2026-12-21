"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  canAccessOrganizer,
  fetchSession,
  logoutAccount,
  type MeSession,
} from "@/lib/api/auth";
import { organizerCabinetHref } from "@/lib/hosts";

export function SessionLinks({
  compact = false,
  stacked = false,
}: {
  compact?: boolean;
  stacked?: boolean;
}) {
  const [session, setSession] = useState<MeSession | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    fetchSession()
      .then((next) => {
        if (alive) setSession(next);
      })
      .catch(() => {
        if (alive) setSession(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (session === undefined) {
    return (
      <span className="text-[0.66rem] font-medium uppercase tracking-[0.16em] text-ink-muted">
        …
      </span>
    );
  }

  if (!session && stacked) {
    return (
      <div className="flex flex-col gap-2">
        <Link href="/login" className="btn btn-secondary btn-sm w-full">
          Войти
        </Link>
        <Link href="/register" className="text-center text-[0.66rem] font-medium uppercase tracking-[0.14em] text-ink-muted transition-colors hover:text-ink">
          Создать аккаунт
        </Link>
      </div>
    );
  }

  if (!session) {
    return (
      <Link
        href="/login"
        className="text-[0.66rem] font-medium uppercase tracking-[0.16em] text-ink transition-opacity hover:opacity-60"
      >
        Войти
      </Link>
    );
  }

  const organizer = canAccessOrganizer(session);
  const host = typeof window !== "undefined" ? window.location.host : "";
  const cabinetHref = organizer ? organizerCabinetHref(host) : "/cabinet";
  const label = organizer ? "Организатор" : "Кабинет";
  const CabinetLink = cabinetHref.startsWith("http") ? "a" : Link;

  return (
    <div
      className={
        compact
          ? "flex items-center gap-3"
          : stacked
            ? "flex flex-col items-start gap-1.5"
            : "flex flex-col items-end gap-1.5"
      }
    >
      <CabinetLink
        href={cabinetHref}
        className="text-[0.66rem] font-medium uppercase tracking-[0.16em] text-ink transition-opacity hover:opacity-60"
      >
        {label}
      </CabinetLink>
      <button
        type="button"
        className="text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted transition-colors hover:text-ink"
        onClick={async () => {
          await logoutAccount();
          setSession(null);
          window.location.href = "/";
        }}
      >
        Выйти
      </button>
    </div>
  );
}
