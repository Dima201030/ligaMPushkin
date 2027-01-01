"use client";

import { useState } from "react";
import { saveAdminSwitch, type AdminSwitchItem, type AdminSwitchTab } from "@/lib/api/admin-switches";
import { useSwitchLive } from "./OwnerSwitchProvider";

const KIND_LABEL: Record<string, string> = {
  tournament: "Турнир",
  match: "Матч",
  registration: "Заявка на турнир",
  team: "Команда",
  team_tie: "Встреча команд",
  tournament_image: "Фото турнира",
  player: "Игрок",
  application: "Заявка игрока",
  rating: "Строка рейтинга",
  club: "Клуб",
  court: "Корт",
  member: "Участник клуба",
  news: "Новость",
  news_image: "Фото новости",
  event: "Событие",
  page: "Страница",
  identity_conflict: "Конфликт слияния",
  audit: "Запись журнала",
};

export function AdminSwitchesDesk({
  tabs,
  disabled,
}: {
  tabs: AdminSwitchTab[];
  disabled: AdminSwitchItem[];
}) {
  const live = useSwitchLive();
  const [tabRows, setTabRows] = useState(tabs);
  const [offRows, setOffRows] = useState(disabled);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle(kind: string, key: string, enabled: boolean, label: string) {
    const id = `${kind}:${key}`;
    setBusy(id);
    setError(null);
    try {
      await saveAdminSwitch({ kind, key, enabled, label });
      live.applySwitch(kind, key, enabled);
      if (kind === "tab") {
        setTabRows((current) => current.map((tab) => (tab.key === key ? { ...tab, enabled } : tab)));
      } else if (enabled) {
        setOffRows((current) => current.filter((item) => !(item.kind === kind && item.key === key)));
      } else {
        setOffRows((current) =>
          current.some((item) => item.kind === kind && item.key === key)
            ? current
            : [...current, { kind, key, label, enabled: false }],
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось сохранить");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="switch-desk">
      {error ? <p className="owner-switch-error">{error}</p> : null}
      <section className="pnl">
        <div className="pnl-head">
          <div>
            <div className="pnl-eyebrow">Кабинет</div>
            <h2 className="pnl-title">Вкладки</h2>
            <p className="pnl-sub">Выключенная вкладка пропадает из меню и не открывается по прямой ссылке. Записи остаются.</p>
          </div>
        </div>
        <ul className="switch-list">
          {tabRows.map((tab) => (
            <li key={tab.key} className="switch-row">
              <span>
                <b>{tab.label}</b>
                <small>{tab.enabled ? "Включена" : "Выключена"}</small>
              </span>
              <button
                type="button"
                className="abtn abtn--sm"
                disabled={busy === `tab:${tab.key}`}
                onClick={() => void toggle("tab", tab.key, !tab.enabled, tab.label)}
              >
                {tab.enabled ? "Выключить" : "Включить"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="pnl">
        <div className="pnl-head">
          <div>
            <div className="pnl-eyebrow">Записи</div>
            <h2 className="pnl-title">Выключенные элементы</h2>
            <p className="pnl-sub">Элемент скрыт в кабинете и на сайте. Включить его можно здесь, запись не удалялась.</p>
          </div>
        </div>
        {offRows.length === 0 ? (
          <p className="org-empty">Выключенных элементов нет.</p>
        ) : (
          <ul className="switch-list">
            {offRows.map((item) => (
              <li key={`${item.kind}:${item.key}`} className="switch-row">
                <span>
                  <b>{item.label}</b>
                  <small>{KIND_LABEL[item.kind] ?? "Элемент"}</small>
                </span>
                <button
                  type="button"
                  className="abtn abtn--sm"
                  disabled={busy === `${item.kind}:${item.key}`}
                  onClick={() => void toggle(item.kind, item.key, true, item.label)}
                >
                  Включить
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
