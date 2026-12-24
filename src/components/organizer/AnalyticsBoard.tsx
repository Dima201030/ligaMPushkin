"use client";

import { useState } from "react";
import type { OrganizerAnalyticsSummary } from "@/lib/api/organizer-analytics";
import { MATCH_STATUS_LABEL, REGISTRATION_STATUS_LABEL, STATUS_BY_VALUE } from "@/lib/domain";
import type { MatchStatus, RegistrationStatus, TournamentStatus } from "@/lib/types";

const TABS = [
  { id: "fill", label: "Заполняемость", n: "01" },
  { id: "matches", label: "Матчи", n: "02" },
  { id: "apps", label: "Заявки", n: "03" },
  { id: "growth", label: "Динамика", n: "04" },
] as const;

function monthLabel(month: string) {
  const [year, mon] = month.split("-");
  const names = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  const idx = Number(mon) - 1;
  return idx >= 0 && idx < 12 ? `${names[idx]} ${year?.slice(2) ?? ""}` : month;
}

export function AnalyticsBoard({ summary }: { summary: OrganizerAnalyticsSummary }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("fill");
  const fillRows = Object.entries(summary.tournaments.byStatus);
  const matchRows = Object.entries(summary.matches.byStatus);
  const appRows = Object.entries(summary.registrations.byStatus);
  const maxGrowth = Math.max(1, ...summary.growth.matches.map((item) => item.count), ...summary.growth.players.map((item) => item.count));

  function exportCsv() {
    const rows = [
      ["Показатель", "Значение"],
      ["Игроки", String(summary.players.approvedActive)],
      ["Турниры", String(summary.tournaments.total)],
      ["Матчи сыграны", String(summary.matches.completed)],
      ["Заявки ждут", String(summary.players.pendingApplications)],
    ];
    const csv = "\uFEFF" + rows.map((row) => row.join(";")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "otla-analytics.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="ahead-actions" style={{ marginBottom: 16 }}>
        <button type="button" className="abtn abtn--primary" onClick={exportCsv}>
          Скачать отчёт CSV
        </button>
      </div>
      <div className="an-tabs" role="tablist" aria-label="Срез аналитики">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`an-tab${tab === item.id ? " is-active" : ""}`}
            onClick={() => setTab(item.id)}
          >
            <i>{item.n}</i>
            {item.label}
          </button>
        ))}
      </div>
      <div className="an-layout">
        <section className="an-stage">
          {tab === "fill" ? (
            <div className="an-panel">
              <div className="an-panel-head">
                <div className="an-panel-lead">
                  <div className="pnl-eyebrow">Турниры по статусам</div>
                  <h2 className="an-title">
                    Сезон в <em>цифрах</em>
                  </h2>
                </div>
                <div className="an-big">
                  <b>{summary.tournaments.total}</b>
                  <span>турниров</span>
                </div>
              </div>
              <StatusBars
                rows={fillRows.map(([status, count]) => [
                  STATUS_BY_VALUE[status as TournamentStatus]?.label ?? status,
                  count,
                ])}
              />
            </div>
          ) : null}
          {tab === "matches" ? (
            <div className="an-panel">
              <div className="an-panel-head">
                <div className="an-panel-lead">
                  <div className="pnl-eyebrow">Матчи</div>
                  <h2 className="an-title">
                    Счёт и <em>очередь</em>
                  </h2>
                </div>
                <div className="an-big">
                  <b>{summary.matches.completed}</b>
                  <span>сыграно</span>
                </div>
              </div>
              <StatusBars
                rows={matchRows.map(([status, count]) => [
                  MATCH_STATUS_LABEL[status as MatchStatus] ?? status,
                  count,
                ])}
              />
            </div>
          ) : null}
          {tab === "apps" ? (
            <div className="an-panel">
              <div className="an-panel-head">
                <div className="an-panel-lead">
                  <div className="pnl-eyebrow">Заявки</div>
                  <h2 className="an-title">
                    Вход и <em>набор</em>
                  </h2>
                </div>
                <div className="an-big">
                  <b>{summary.players.pendingApplications}</b>
                  <span>ждут подтверждения</span>
                </div>
              </div>
              <StatusBars
                rows={appRows.map(([status, count]) => [
                  REGISTRATION_STATUS_LABEL[status as RegistrationStatus] ?? status,
                  count,
                ])}
              />
            </div>
          ) : null}
          {tab === "growth" ? (
            <div className="an-panel">
              <div className="an-panel-head">
                <div className="an-panel-lead">
                  <div className="pnl-eyebrow">Динамика с {summary.growth.since}</div>
                  <h2 className="an-title">
                    Игроки и <em>матчи</em>
                  </h2>
                </div>
              </div>
              {summary.growth.matches.length === 0 && summary.growth.players.length === 0 ? (
                <p className="org-empty">За выбранный период данных нет.</p>
              ) : (
                <div className="an-cscroll">
                  <div className="an-bars">
                    {(summary.growth.matches.length ? summary.growth.matches : summary.growth.players).map((point) => (
                      <div className="an-bar" key={point.month}>
                        <span className="an-bar-v">{point.count}</span>
                        <span className="an-bar-col">
                          <i style={{ height: `${Math.round((point.count / maxGrowth) * 100)}%` }} />
                        </span>
                        <b>{monthLabel(point.month)}</b>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
    </>
  );
}

function StatusBars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, count]) => count));
  if (rows.length === 0) return <p className="org-empty">Пока нет записей.</p>;
  return (
    <div className="an-cscroll">
      <div className="an-bars">
        {rows.map(([label, count]) => (
          <div className="an-bar" key={label}>
            <span className="an-bar-v">{count}</span>
            <span className="an-bar-col">
              <i style={{ height: `${Math.round((count / max) * 100)}%` }} />
            </span>
            <b>{label}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
