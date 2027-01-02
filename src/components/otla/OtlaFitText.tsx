"use client";

import { useLayoutEffect, useRef } from "react";

function textWidth(node: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const rangeWidth = range.getBoundingClientRect().width;
  return Math.max(rangeWidth, node.scrollWidth);
}

function longestWordWidth(node: HTMLElement) {
  const words = (node.textContent || "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;
  const probe = document.createElement("span");
  const style = getComputedStyle(node);
  probe.style.cssText = [
    "position:absolute",
    "visibility:hidden",
    "white-space:nowrap",
    `font:${style.font}`,
    `font-style:${style.fontStyle}`,
    `font-weight:${style.fontWeight}`,
    `letter-spacing:${style.letterSpacing}`,
    `text-transform:${style.textTransform}`,
  ].join(";");
  node.appendChild(probe);
  let widest = 0;
  for (const word of words) {
    probe.textContent = word;
    widest = Math.max(widest, probe.getBoundingClientRect().width);
  }
  probe.remove();
  return widest;
}

export function OtlaFitText({
  as = "div",
  className,
  children,
  byLine = false,
  ...rest
}: {
  as?: "h1" | "div";
  className?: string;
  children: React.ReactNode;
  byLine?: boolean;
} & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const fit = () => {
      el.style.removeProperty("font-size");
      const lines = byLine
        ? Array.from(el.querySelectorAll<HTMLElement>(":scope > span"))
        : [el];
      if (lines.length === 0) return;

      const base = Number.parseFloat(getComputedStyle(el).fontSize);
      const floor = byLine ? Math.max(22, Math.round(base * 0.42)) : 15;
      const fits = () =>
        lines.every((line) => {
          const limit = Math.max(line.clientWidth, 1);
          return byLine ? textWidth(line) <= limit : longestWordWidth(line) <= limit;
        });

      if (fits()) return;

      let low = floor;
      let high = base;
      let best = floor;
      for (let i = 0; i < 12; i += 1) {
        const mid = (low + high) / 2;
        el.style.fontSize = `${mid}px`;
        if (fits()) {
          best = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      el.style.fontSize = `${best}px`;
    };

    fit();
    void document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    if (el.parentElement) observer.observe(el.parentElement);
    return () => observer.disconnect();
  }, [byLine, children]);

  if (as === "h1") {
    return (
      <h1
        ref={ref as React.RefObject<HTMLHeadingElement>}
        className={className}
        {...rest}
      >
        {children}
      </h1>
    );
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={className}
      {...rest}
    >
      {children}
    </div>
  );
}
