"use client";

import { useEffect, useState } from "react";
import { LIVE_CLUB } from "@/lib/live-ui";
import { OrganizerHeader } from "./OrganizerUI";

export function ClubLiveHeader({
  name,
  city,
  slug,
  actions,
}: {
  name: string;
  city: string;
  slug: string;
  actions?: React.ReactNode;
}) {
  const [title, setTitle] = useState(name);
  const [eyebrow, setEyebrow] = useState(city || slug);

  useEffect(() => {
    setTitle(name);
    setEyebrow(city || slug);
  }, [name, city, slug]);

  useEffect(() => {
    const onClub = (event: Event) => {
      const detail = (event as CustomEvent<{ name?: string; city?: string }>).detail;
      if (detail?.name) setTitle(detail.name);
      if (detail?.city !== undefined) setEyebrow(detail.city || slug);
    };
    window.addEventListener(LIVE_CLUB, onClub);
    return () => window.removeEventListener(LIVE_CLUB, onClub);
  }, [slug]);

  return (
    <OrganizerHeader
      eyebrow={eyebrow}
      title={title}
      description="Настройки, корты и участники этого клуба. Отдельных пунктов «Настройки» и «Участники» в меню нет."
      actions={actions}
    />
  );
}
