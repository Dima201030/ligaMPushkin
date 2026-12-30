"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { packNewsFeedColumns, packedNewsFeedHeight } from "@/lib/news-feed-pack";

const DESKTOP_QUERY = "(min-width: 900px)";
const GAP = 20;

function clearCard(card: HTMLElement) {
  card.style.position = "";
  card.style.width = "";
  card.style.left = "";
  card.style.top = "";
}

export function NewsFeedList({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);

  useLayoutEffect(() => {
    const feed = ref.current;
    if (!feed) return;

    let frame = 0;
    const pack = () => {
      const cards = [...feed.querySelectorAll<HTMLElement>(":scope > .news-feed-card")];
      const desktop = window.matchMedia(DESKTOP_QUERY).matches;
      if (!desktop || cards.length < 2) {
        feed.classList.remove("is-packed");
        feed.style.height = "";
        cards.forEach(clearCard);
        return;
      }

      const gap = GAP;
      const width = feed.clientWidth;
      const columnWidth = (width - gap) / 2;
      const first = cards[0];
      clearCard(first);
      first.style.width = "100%";

      const rest = cards.slice(1);
      rest.forEach((card) => {
        card.style.position = "absolute";
        card.style.width = `${columnWidth}px`;
        card.style.left = "0px";
        card.style.top = "0px";
      });

      const heights = rest.map((card) => card.offsetHeight);
      const placements = packNewsFeedColumns(heights, gap);
      const origin = first.offsetHeight + gap;
      placements.forEach((placement, index) => {
        const card = rest[index];
        card.style.left = placement.column === 0 ? "0px" : `${columnWidth + gap}px`;
        card.style.top = `${origin + placement.top}px`;
      });

      feed.classList.add("is-packed");
      feed.style.height = `${origin + packedNewsFeedHeight(placements, heights, gap)}px`;
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(pack);
    };

    pack();
    const observer = new ResizeObserver(schedule);
    observer.observe(feed);
    feed.querySelectorAll(".news-feed-card, img").forEach((node) => observer.observe(node));
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <ol className="news-feed" ref={ref}>
      {children}
    </ol>
  );
}
