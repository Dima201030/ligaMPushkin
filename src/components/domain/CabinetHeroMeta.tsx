"use client";

import { useEffect, useState } from "react";
import { LIVE_PROFILE } from "@/lib/live-ui";
import { publicCity } from "@/lib/utils";

export function CabinetHeroCity({ city }: { city: string }) {
  const [value, setValue] = useState(city);
  useEffect(() => {
    setValue(city);
  }, [city]);
  useEffect(() => {
    const onProfile = (event: Event) => {
      const detail = (event as CustomEvent<{ city?: string }>).detail;
      if (detail?.city !== undefined) setValue(detail.city);
    };
    window.addEventListener(LIVE_PROFILE, onProfile);
    return () => window.removeEventListener(LIVE_PROFILE, onProfile);
  }, []);
  if (!publicCity(value)) return null;
  return <span className="tag">{value}</span>;
}

export function CabinetHeroBio({ bio, fallback }: { bio: string; fallback: string }) {
  const [value, setValue] = useState(bio);
  useEffect(() => {
    setValue(bio);
  }, [bio]);
  useEffect(() => {
    const onProfile = (event: Event) => {
      const detail = (event as CustomEvent<{ bio?: string }>).detail;
      if (detail?.bio !== undefined) setValue(detail.bio);
    };
    window.addEventListener(LIVE_PROFILE, onProfile);
    return () => window.removeEventListener(LIVE_PROFILE, onProfile);
  }, []);
  return <p>{value || fallback}</p>;
}
