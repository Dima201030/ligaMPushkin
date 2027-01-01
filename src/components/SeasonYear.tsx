"use client";

import { useEffect, useState } from "react";
import { currentSeasonYear, msUntilNextSeasonYear } from "@/lib/season";

export function useSeasonYear() {
  const [year, setYear] = useState(() => currentSeasonYear());

  useEffect(() => {
    let timer = 0;
    const sync = () => {
      setYear(currentSeasonYear());
      timer = window.setTimeout(sync, msUntilNextSeasonYear());
    };
    sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") setYear(currentSeasonYear());
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  return year;
}

export function SeasonYear() {
  return <>{useSeasonYear()}</>;
}
