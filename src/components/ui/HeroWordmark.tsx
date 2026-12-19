"use client";

import { useEffect, useState } from "react";
import { TennisBall } from "@/components/ui/TennisBall";
import { CLUB } from "@/lib/domain";

/**
 * boot  — OTLA set, ball not yet seated
 * burst — ball settles into the letter O
 * idle  — O outline stays visible around the ball; full name is shown
 */
type Phase = "boot" | "burst" | "idle";

export function HeroWordmark() {
  const [phase, setPhase] = useState<Phase>("boot");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase("idle");
      return;
    }

    const timers = [
      window.setTimeout(() => setPhase("burst"), 480),
      window.setTimeout(() => setPhase("idle"), 480 + 1750),
    ];

    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  return (
    <>
      <h1
        className="hero-wordmark"
        data-phase={phase}
        aria-label={`${CLUB.productName}, ${CLUB.fullName}`}
      >
        <span className="hero-brand" aria-hidden="true">
          <span className="hero-letter hero-letter--o">
            O
            <span className="hero-ball-slot">
              <TennisBall />
            </span>
          </span>
          <span className="hero-word hero-word--rest">TLA</span>
        </span>
      </h1>
      <p className="hero-expansion" data-phase={phase}>
        {CLUB.fullName}
      </p>
    </>
  );
}
