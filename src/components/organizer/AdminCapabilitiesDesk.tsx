"use client";

import { useMemo, useState } from "react";
import type { Player } from "@/lib/types";
import { PlayerCapabilitiesPanel } from "./PlayerCapabilitiesPanel";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";

export function AdminCapabilitiesDesk({ players }: { players: Player[] }) {
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return players
      .filter((player) => !player.isPlaceholder)
      .filter((player) =>
        needle
          ? `${player.firstName} ${player.lastName} ${player.email ?? ""}`.toLowerCase().includes(needle)
          : true,
      );
  }, [players, query]);
  const open = rows.find((player) => player.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <label className="block max-w-xl">
        <span className="field-label">Найти человека</span>
        <input
          className="field"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Имя или email"
        />
      </label>
      <ul className="divide-y divide-line border-y border-line">
        {rows.map((player) => (
          <Switchable kind="player" itemKey={player.id} key={player.id}>
          <li className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="text-[0.92rem] font-medium text-ink">
                {player.firstName} {player.lastName}
              </p>
              <p className="text-[0.72rem] text-ink-muted">{player.email ?? "без email"}</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setOpenId(player.id === openId ? null : player.id)}
            >
              {player.id === openId ? "Скрыть права" : "Права"}
            </button>
            <OwnerElementSwitch kind="player" itemKey={player.id} label={`${player.lastName} ${player.firstName}`} />
          </li>
          </Switchable>
        ))}
      </ul>
      {open ? (
        <div className="border border-line p-4">
          <p className="mb-3 text-[0.92rem] font-medium text-ink">
            {open.firstName} {open.lastName}
          </p>
          <PlayerCapabilitiesPanel playerId={open.id} />
        </div>
      ) : null}
    </div>
  );
}
