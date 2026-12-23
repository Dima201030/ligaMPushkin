"use client";

import { useEffect, useState } from "react";

export function OtlaImg({
  src,
  alt,
  fallback = "/otla/img/court-net.webp",
  className,
  fetchPriority,
}: {
  src?: string | null;
  alt: string;
  fallback?: string;
  className?: string;
  fetchPriority?: "high" | "low" | "auto";
}) {
  const initial = src || fallback;
  const [current, setCurrent] = useState(initial);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrent(src || fallback);
    setFailed(false);
  }, [src, fallback]);

  if (failed) {
    return <span className={className} role="img" aria-label={alt} />;
  }

  return (
    <img
      className={className}
      src={current}
      alt={alt}
      fetchPriority={fetchPriority}
      onError={() => {
        if (current !== fallback) {
          setCurrent(fallback);
          return;
        }
        setFailed(true);
      }}
    />
  );
}
