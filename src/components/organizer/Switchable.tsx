"use client";

import { useSwitchLive } from "./OwnerSwitchProvider";

export function Switchable({
  kind,
  itemKey,
  children,
}: {
  kind: string;
  itemKey: string;
  children: React.ReactNode;
}) {
  const live = useSwitchLive();
  if (live.isHidden(kind, itemKey)) return null;
  return (
    <span data-switch={`${kind}:${itemKey}`} style={{ display: "contents" }}>
      {children}
    </span>
  );
}
