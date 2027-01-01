"use client";

import { useState } from "react";
import { saveAdminSwitch } from "@/lib/api/admin-switches";
import { useSwitchLive } from "./OwnerSwitchProvider";

export function OwnerElementSwitch({
  kind,
  itemKey,
  label,
}: {
  kind: string;
  itemKey: string;
  label: string;
}) {
  const live = useSwitchLive();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!live.owner) return null;
  const enabled = !live.isHidden(kind, itemKey);

  return (
    <span className="owner-switch">
      <button
        type="button"
        className="abtn abtn--sm"
        disabled={busy}
        onClick={async (event) => {
          event.preventDefault();
          event.stopPropagation();
          const next = !enabled;
          setBusy(true);
          setError(null);
          try {
            await saveAdminSwitch({ kind, key: itemKey, enabled: next, label });
            live.applySwitch(kind, itemKey, next);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось сохранить");
          } finally {
            setBusy(false);
          }
        }}
      >
        {enabled ? "Выключить" : "Включить"}
      </button>
      {error ? <small className="owner-switch-error">{error}</small> : null}
    </span>
  );
}
