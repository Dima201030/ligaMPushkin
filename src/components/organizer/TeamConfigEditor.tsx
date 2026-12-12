"use client";

import { Plus, Trash2 } from "lucide-react";
import type { TeamConfig, TeamRubberKind } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Safety ceiling aligned with Go teams.MaxRubbersPerTie — not a product “meeting = N” rule. */
export const MAX_RUBBERS_PER_TIE = 32;

const DEFAULT_TEAM_CONFIG: TeamConfig = {
  rosterMin: 3,
  rosterMax: 8,
  rubbers: [
    { kind: "singles", label: "Одиночка 1" },
    { kind: "singles", label: "Одиночка 2" },
    { kind: "doubles", label: "Пара" },
  ],
  winTarget: 2,
  allowDraw: false,
  tiebreak: "games",
  lineupMode: "blind",
  playerCanPlayMultiple: true,
  maxRubbersPerPlayer: 2,
  gameTarget: 0,
};

export function minPlayersToField(config: TeamConfig): number {
  const slots = config.rubbers.reduce(
    (sum, item) => sum + (item.kind === "doubles" ? 2 : 1),
    0,
  );
  const perPlayer = config.playerCanPlayMultiple ? Math.max(1, config.maxRubbersPerPlayer) : 1;
  let need = Math.ceil(slots / perPlayer);
  if (config.rubbers.some((item) => item.kind === "doubles")) {
    need = Math.max(need, 2);
  }
  return Math.max(need, 1);
}

export function defaultTeamConfig(): TeamConfig {
  return {
    ...DEFAULT_TEAM_CONFIG,
    rubbers: DEFAULT_TEAM_CONFIG.rubbers.map((item) => ({ ...item })),
  };
}

export function TeamConfigEditor({
  value,
  onChange,
  idPrefix = "team",
}: {
  value: TeamConfig;
  onChange: (next: TeamConfig) => void;
  idPrefix?: string;
}) {
  function patch(next: Partial<TeamConfig>) {
    onChange({ ...value, ...next });
  }

  function updateRubber(index: number, next: Partial<{ kind: TeamRubberKind; label: string }>) {
    const rubbers = value.rubbers.map((item, i) => (i === index ? { ...item, ...next } : item));
    patch({ rubbers });
  }

  function addRubber(kind: TeamRubberKind) {
    if (value.rubbers.length >= MAX_RUBBERS_PER_TIE) return;
    const count = value.rubbers.filter((item) => item.kind === kind).length + 1;
    patch({
      rubbers: [
        ...value.rubbers,
        { kind, label: kind === "singles" ? `Одиночка ${count}` : `Пара ${count}` },
      ],
    });
  }

  function removeRubber(index: number) {
    patch({ rubbers: value.rubbers.filter((_, i) => i !== index) });
  }

  const required = minPlayersToField(value);

  return (
    <div className="space-y-5">
      <div>
        <span className="field-label">Состав встречи</span>
        <div className="space-y-2">
          {value.rubbers.map((rubber, index) => (
            <div key={`${rubber.kind}-${index}`} className="flex flex-wrap items-center gap-2">
              <select
                className="field w-36"
                value={rubber.kind}
                onChange={(event) => updateRubber(index, { kind: event.target.value as TeamRubberKind })}
                aria-label={`Тип мини-матча ${index + 1}`}
              >
                <option value="singles">Одиночка</option>
                <option value="doubles">Пара</option>
              </select>
              <input
                className="field min-w-[10rem] flex-1"
                value={rubber.label}
                maxLength={60}
                onChange={(event) => updateRubber(index, { label: event.target.value })}
                aria-label={`Название мини-матча ${index + 1}`}
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm text-ink-muted"
                onClick={() => removeRubber(index)}
                disabled={value.rubbers.length <= 1}
                aria-label={`Удалить мини-матч ${index + 1}`}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => addRubber("singles")}
            disabled={value.rubbers.length >= MAX_RUBBERS_PER_TIE}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Одиночка
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => addRubber("doubles")}
            disabled={value.rubbers.length >= MAX_RUBBERS_PER_TIE}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Пара
          </button>
        </div>
        <p className="mt-2 text-[0.66rem] leading-relaxed text-ink-muted">
          Сейчас в регламенте {value.rubbers.length}{" "}
          {value.rubbers.length === 1 ? "мини-матч" : value.rubbers.length < 5 ? "мини-матча" : "мини-матчей"}
          — число одиночек и пар задаёте вы. Для расстановки нужно минимум {required}{" "}
          {required === 1 ? "игрок" : required < 5 ? "игрока" : "игроков"} с учётом лимита выходов.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="field-label">Победа во встрече</span>
          <select className="field" value={value.winTarget} onChange={(event) => patch({ winTarget: Number(event.target.value) })}>
            <option value={0}>Играть все мини-матчи</option>
            {value.rubbers.map((_, index) => (
              <option key={index} value={index + 1}>
                До {index + 1} {index === 0 ? "победы" : "побед"}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="field-label">Регламент геймов</span>
          <select
            className="field"
            value={value.gameTarget ?? 0}
            onChange={(event) => patch({ gameTarget: Number(event.target.value) })}
          >
            <option value={0}>Полный сет</option>
            <option value={4}>До 4 геймов</option>
            <option value={6}>До 6 геймов</option>
            <option value={8}>До 8 геймов</option>
            <option value={10}>До 10 геймов</option>
          </select>
        </label>
        <label className="block">
          <span className="field-label">Минимальный состав</span>
          <input
            type="number"
            min={1}
            max={30}
            className="field"
            value={value.rosterMin}
            onChange={(event) => patch({ rosterMin: Number(event.target.value) })}
          />
        </label>
        <label className="block">
          <span className="field-label">Максимальный состав</span>
          <input
            type="number"
            min={1}
            max={30}
            className="field"
            value={value.rosterMax}
            onChange={(event) => patch({ rosterMax: Number(event.target.value) })}
          />
        </label>
      </div>
      <p className="text-[0.66rem] leading-relaxed text-ink-muted">
        У команд могут быть разные составы — важно уложиться в минимум и максимум. Число
        одиночек и пар во встрече задаёте отдельно выше.
      </p>
      <p className="text-[0.66rem] leading-relaxed text-ink-muted">
        Если сыграли больше геймов, чем в регламенте (например, полный сет при «до 4»), счёт всё равно принимается.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Равенство по мини-матчам</span>
          <select
            className="field"
            value={value.allowDraw ? "draw" : value.tiebreak}
            onChange={(event) => {
              const next = event.target.value;
              if (next === "draw") {
                patch({ allowDraw: true, tiebreak: "none" });
              } else {
                patch({ allowDraw: false, tiebreak: next as TeamConfig["tiebreak"] });
              }
            }}
          >
            <option value="games">Решают геймы</option>
            <option value="sets">Решают сеты</option>
            <option value="draw">Ничья допустима</option>
          </select>
        </label>
        <label className="block">
          <span className="field-label">Расстановка</span>
          <select
            className="field"
            value={value.lineupMode}
            onChange={(event) => patch({ lineupMode: event.target.value as TeamConfig["lineupMode"] })}
          >
            <option value="blind">Закрытая: капитаны сдают одновременно</option>
            <option value="open">Открытая: состав виден сразу</option>
          </select>
        </label>
      </div>

      <div className="space-y-3 border-t border-line pt-4">
        <label className="flex items-start gap-2.5 text-[0.78rem] text-ink-soft">
          <input
            type="checkbox"
            className="mt-0.5 size-3.5 accent-[var(--color-accent)]"
            checked={value.playerCanPlayMultiple}
            onChange={(event) =>
              patch({
                playerCanPlayMultiple: event.target.checked,
                maxRubbersPerPlayer: event.target.checked ? Math.max(2, value.maxRubbersPerPlayer) : 1,
              })
            }
          />
          <span>
            Игрок может играть несколько мини-матчей во встрече
            <span className="mt-0.5 block text-[0.66rem] text-ink-muted">
              Например, одну одиночку и пару. Если выключено, каждый играет ровно один мини-матч.
            </span>
          </span>
        </label>
        {value.playerCanPlayMultiple && (
          <label className="block max-w-[14rem]">
            <span className="field-label">Максимум мини-матчей на игрока</span>
            <input
              type="number"
              min={1}
              max={value.rubbers.length}
              className="field"
              value={value.maxRubbersPerPlayer}
              onChange={(event) => patch({ maxRubbersPerPlayer: Number(event.target.value) })}
            />
          </label>
        )}
      </div>

      <p className={cn("text-[0.66rem] leading-relaxed", value.winTarget === 0 && !value.allowDraw ? "text-ink-muted" : "text-ink-faint")}>
        Победа считается по выигранным мини-матчам. Счёт встречи пересчитывается автоматически и вручную не правится.
      </p>
    </div>
  );
}
