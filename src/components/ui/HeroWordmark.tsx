"use client";

import { useEffect, useState } from "react";
import { TennisBall } from "@/components/ui/TennisBall";
import { CLUB } from "@/lib/domain";

/**
 * boot   — OTLA set, ball waiting inside O
 * escape — ball tries to leave the letter O and fails
 * idle   — ball stays trapped; O still reads as O; full name is shown
 */
type Phase = "boot" | "escape" | "idle";

const ESCAPE_MS = 2800;

export function HeroWordmark() {
  const [phase, setPhase] = useState<Phase>("boot");

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase("idle");
      return;
    }

    const timers = [
      window.setTimeout(() => setPhase("escape"), 420),
      window.setTimeout(() => setPhase("idle"), 420 + ESCAPE_MS),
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
            <span className="hero-o-glyph">O</span>
            <span className="hero-o-counter">
              <span className="hero-ball-slot">
                <TennisBall />
              </span>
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
