"use client";

import { useEffect, useState } from "react";
import {
  fetchPlayerCapabilities,
  savePlayerCapabilities,
  type CapabilityItem,
} from "@/lib/api/capabilities";

export function PlayerCapabilitiesPanel({ playerId }: { playerId: string }) {
  const [catalog, setCatalog] = useState<CapabilityItem[]>([]);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchPlayerCapabilities(playerId)
      .then((data) => {
        if (cancelled) return;
        setCatalog(data.catalog);
        const next: Record<string, boolean> = {};
        for (const item of data.catalog) {
          next[item.id] = data.capabilities.includes(item.id);
        }
        setEnabled(next);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Не удалось загрузить права");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  async function toggle(id: string, value: boolean) {
    const next = { ...enabled, [id]: value };
    setEnabled(next);
    setBusy(true);
    setError(null);
    setSaved(null);
    const capabilities = Object.entries(next)
      .filter(([, on]) => on)
      .map(([cap]) => cap);
    const result = await savePlayerCapabilities(playerId, capabilities);
    setBusy(false);
    if (!result.ok) {
      setEnabled(enabled);
      setError(result.error);
      return;
    }
    setSaved("Права сохранены");
  }

  return (
    <div className="space-y-3 border-t border-line pt-4">
      <div>
        <p className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Права</p>
        <p className="mt-1 text-[0.72rem] leading-relaxed text-ink-muted">
          Тумблеры решают, что человек может делать. Роль больше не выдаёт доступ.
        </p>
      </div>
      {catalog.length === 0 && !error ? (
        <p className="text-[0.72rem] text-ink-muted">Загружаем права…</p>
      ) : null}
      <ul className="grid gap-2 sm:grid-cols-2">
        {catalog.map((item) => (
          <li key={item.id}>
            <label className="flex items-center justify-between gap-3 border border-line px-3 py-2 text-[0.78rem] text-ink">
              <span>{item.label}</span>
              <input
                type="checkbox"
                className="size-4 accent-[var(--color-navy,#0b1f3a)]"
                checked={Boolean(enabled[item.id])}
                disabled={busy}
                onChange={(event) => void toggle(item.id, event.target.checked)}
              />
            </label>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="text-[0.72rem] text-negative">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-[0.72rem] text-positive">
          {saved}
        </p>
      ) : null}
    </div>
  );
}
