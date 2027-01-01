"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { useSwitchLive } from "./OwnerSwitchProvider";
import {
  approveOrganizerApplication,
  listOrganizerApplications,
  rejectOrganizerApplication,
  type LeagueApplication,
} from "@/lib/api/auth";
import {
  listPlaceholderPlayers,
  mergePlaceholderPlayer,
  type PlaceholderPlayer,
} from "@/lib/api/organizer-players";
import type { CategorySlug } from "@/lib/types";
import { CATEGORIES } from "@/lib/domain";
import { timeAgo } from "@/lib/utils";
import { DemoNote } from "./OrganizerUI";
import { PlayerPicker } from "./PlayerPicker";

interface Draft {
  firstName: string;
  lastName: string;
  level: CategorySlug;
}

function scoreNameMatch(account: LeagueApplication, placeholder: PlaceholderPlayer): number {
  const a = `${account.lastName} ${account.firstName}`.trim().toLowerCase();
  const b = `${placeholder.lastName} ${placeholder.firstName}`.trim().toLowerCase();
  if (a === b) return 3;
  if (account.lastName.trim().toLowerCase() === placeholder.lastName.trim().toLowerCase()) return 2;
  if (a.includes(placeholder.lastName.trim().toLowerCase()) || b.includes(account.lastName.trim().toLowerCase())) {
    return 1;
  }
  return 0;
}

function initials(first: string, last: string) {
  return `${(last[0] ?? "").toUpperCase()}${(first[0] ?? "").toUpperCase()}` || "—";
}

export function AccountApprovals() {
  const [accounts, setAccounts] = useState<LeagueApplication[]>([]);
  const [placeholders, setPlaceholders] = useState<PlaceholderPlayer[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [mergeTarget, setMergeTarget] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");

  const refresh = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const [list, ph] = await Promise.all([listOrganizerApplications(), listPlaceholderPlayers()]);
      setAccounts(list);
      setPlaceholders(ph);
      setLoadState("ready");
    } catch {
      setLoadState("error");
      setLoadError("Не удалось загрузить заявки. Проверьте, что API платформы запущен и вы вошли как организатор.");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onSwitch = () => {
      void refresh();
    };
    window.addEventListener("otla-switch-change", onSwitch);
    return () => window.removeEventListener("otla-switch-change", onSwitch);
  }, [refresh]);

  function draftFor(account: LeagueApplication): Draft {
    return (
      drafts[account.id] ?? {
        firstName: account.firstName,
        lastName: account.lastName,
        level: account.level,
      }
    );
  }

  function updateDraft(account: LeagueApplication, patch: Partial<Draft>) {
    setDrafts((current) => ({
      ...current,
      [account.id]: { ...draftFor(account), ...patch },
    }));
  }

  async function approve(account: LeagueApplication) {
    const draft = draftFor(account);
    if (!draft.firstName.trim() || !draft.lastName.trim()) {
      setNotice("Имя и фамилия не могут быть пустыми — проверьте данные перед подтверждением.");
      return;
    }

    setBusyId(account.id);
    setNotice(null);
    try {
      await approveOrganizerApplication(account.id, draft);
      setDrafts((current) => {
        const next = { ...current };
        delete next[account.id];
        return next;
      });
      await refresh();
      setNotice(
        `Аккаунт ${draft.firstName} ${draft.lastName} подтверждён. Игрок может войти в кабинет с указанным при регистрации паролем.`,
      );
    } catch {
      setNotice("Не удалось подтвердить заявку. Повторите попытку или проверьте сессию организатора.");
    } finally {
      setBusyId(null);
    }
  }

  async function reject(account: LeagueApplication) {
    const name = `${account.firstName} ${account.lastName}`;
    if (!window.confirm(`Отклонить заявку ${name}? Игрок не сможет войти на платформу.`)) return;

    setBusyId(account.id);
    setNotice(null);
    try {
      await rejectOrganizerApplication(account.id);
      await refresh();
      setNotice(`Заявка ${name} отклонена. Игрок увидит статус при попытке входа.`);
    } catch {
      setNotice("Не удалось отклонить заявку. Повторите попытку или проверьте сессию организатора.");
    } finally {
      setBusyId(null);
    }
  }

  async function merge(account: LeagueApplication) {
    const placeholderId = mergeTarget[account.id];
    if (!placeholderId) {
      setNotice("Выберите заготовку игрока для объединения.");
      return;
    }
    const ph = placeholders.find((item) => item.id === placeholderId);
    const label = ph ? `${ph.lastName} ${ph.firstName}` : "заготовку";
    if (
      !window.confirm(
        `Объединить заявку ${account.firstName} ${account.lastName} (${account.email}) с заготовкой ${label}? Сохранятся турниры/рейтинг заготовки; вход — по паролю из заявки.`,
      )
    ) {
      return;
    }

    setBusyId(account.id);
    setNotice(null);
    const result = await mergePlaceholderPlayer(placeholderId, account.id);
    if (!result.ok) {
      setNotice(result.error);
      setBusyId(null);
      return;
    }
    setMergeTarget((current) => {
      const next = { ...current };
      delete next[account.id];
      return next;
    });
    await refresh();
    setNotice(`Заявка связана с ${label}. Игрок может войти с email и паролем из регистрации.`);
    setBusyId(null);
  }

  const live = useSwitchLive();
  const shown = accounts.filter((account) => !live.isHidden("application", account.id));
  const pending = useMemo(() => shown.filter((account) => account.status === "pending"), [shown]);
  const approved = useMemo(() => shown.filter((account) => account.status === "approved"), [shown]);
  const rejected = useMemo(() => shown.filter((account) => account.status === "rejected"), [shown]);
  const visible = tab === "pending" ? pending : tab === "approved" ? approved : rejected;
  const placeholdersByAccount = useMemo(() => {
    const map: Record<string, PlaceholderPlayer[]> = {};
    for (const account of pending) {
      map[account.id] = [...placeholders].sort((a, b) => scoreNameMatch(account, b) - scoreNameMatch(account, a));
    }
    return map;
  }, [pending, placeholders]);

  if (loadState === "loading") {
    return <p className="org-empty">Загружаем заявки…</p>;
  }

  if (loadState === "error") {
    return (
      <div className="org-empty">
        <p role="alert">{loadError}</p>
        <button type="button" className="abtn" onClick={() => void refresh()}>
          Повторить
        </button>
      </div>
    );
  }

  return (
    <div className="apps">
      <div className="apps-main">
        <div className="apptabs" role="tablist" aria-label="Статус заявок">
          <button className={`apptab apptab--warn${tab === "pending" ? " is-active" : ""}`} type="button" onClick={() => setTab("pending")}>
            Новые <b>{pending.length}</b>
          </button>
          <button className={`apptab${tab === "approved" ? " is-active" : ""}`} type="button" onClick={() => setTab("approved")}>
            Подтверждённые <b>{approved.length}</b>
          </button>
          <button className={`apptab${tab === "rejected" ? " is-active" : ""}`} type="button" onClick={() => setTab("rejected")}>
            Отклонённые <b>{rejected.length}</b>
          </button>
        </div>

        <div className={`applist${visible.length === 0 ? " is-empty" : ""}`}>
          {visible.length === 0 ? (
            <div className="app-empty">
              <b>{tab === "pending" ? "Новых заявок нет" : "В этом списке пусто"}</b>
              <span>
                {tab === "pending"
                  ? "Все аккаунты проверены. Новая регистрация появится здесь."
                  : "Когда заявка сменит статус, она появится в этой вкладке."}
              </span>
            </div>
          ) : (
            visible.map((account) => {
              const draft = draftFor(account);
              const disabled = busyId === account.id;
              const pendingRow = account.status === "pending";
              return (
                <article key={account.id} className={`arow${pendingRow ? " arow--fresh" : ""}`}>
                  <OwnerElementSwitch
                    kind="application"
                    itemKey={account.id}
                    label={`${account.lastName} ${account.firstName}`}
                  />
                  <span className="arow-ava">{initials(draft.firstName, draft.lastName)}</span>
                  <div className="arow-main">
                    <div className="arow-name">
                      <b>
                        {draft.lastName || "Без фамилии"} {draft.firstName}
                      </b>
                      <span className={`pill ${pendingRow ? "pill--warn" : account.status === "approved" ? "pill--open" : "pill--bad"}`}>
                        <i />
                        {pendingRow ? "Новая" : account.status === "approved" ? "Подтверждён" : "Отклонена"}
                      </span>
                    </div>
                    <div className="arow-contacts">
                      <span>{account.email}</span>
                      {account.phone ? <span>{account.phone}</span> : null}
                    </div>
                    <div className="arow-meta">
                      <span>
                        Заявка: <b>{timeAgo(account.submittedAt)}</b>
                      </span>
                      {account.reviewedAt ? (
                        <span>
                          Проверено: <b>{timeAgo(account.reviewedAt)}</b>
                        </span>
                      ) : null}
                    </div>
                    {pendingRow ? (
                      <div className="aform-grid" style={{ marginTop: 12 }}>
                        <label className="afield">
                          <span>Имя</span>
                          <input value={draft.firstName} onChange={(event) => updateDraft(account, { firstName: event.target.value })} />
                        </label>
                        <label className="afield">
                          <span>Фамилия</span>
                          <input value={draft.lastName} onChange={(event) => updateDraft(account, { lastName: event.target.value })} />
                        </label>
                      </div>
                    ) : null}
                    {pendingRow && placeholders.length > 0 ? (
                      <div style={{ marginTop: 12 }}>
                        <PlayerPicker
                          label="Связать с заготовкой"
                          players={(placeholdersByAccount[account.id] ?? placeholders).map((ph) => ({
                            id: ph.id,
                            firstName: ph.firstName,
                            lastName: ph.lastName,
                            level: ph.level,
                            rating: ph.rating,
                            isPlaceholder: true,
                            hint: scoreNameMatch(account, ph) >= 2 ? "похожее ФИО" : undefined,
                          }))}
                          value={mergeTarget[account.id] ?? ""}
                          onChange={(playerId) =>
                            setMergeTarget((current) => ({
                              ...current,
                              [account.id]: playerId,
                            }))
                          }
                          disabled={disabled}
                          placeholder="Не объединять"
                          searchPlaceholder="Фамилия, имя, категория…"
                          emptyText="Заготовки не найдены"
                          clearLabel="Не объединять"
                          ariaLabel={`Заготовка для объединения с заявкой ${account.firstName} ${account.lastName}`}
                        />
                        <button
                          className="abtn abtn--sm"
                          type="button"
                          disabled={disabled || !mergeTarget[account.id]}
                          onClick={() => void merge(account)}
                          style={{ marginTop: 8 }}
                        >
                          Объединить
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <div className="arow-level">
                    {pendingRow ? (
                      <>
                        <label>Стартовая категория</label>
                        <div className="a-select">
                          <select
                            value={draft.level}
                            onChange={(event) => updateDraft(account, { level: event.target.value as CategorySlug })}
                          >
                            {CATEGORIES.map((category) => (
                              <option key={category.slug} value={category.slug}>
                                {category.name} — {category.note}
                              </option>
                            ))}
                          </select>
                        </div>
                      </>
                    ) : (
                      <span className="arow-level-ro">
                        Категория<b>{account.level}</b>
                      </span>
                    )}
                  </div>
                  <div className="arow-actions">
                    {pendingRow ? (
                      <>
                        <button className="abtn abtn--ok abtn--sm" type="button" disabled={disabled} onClick={() => void approve(account)}>
                          Подтвердить
                        </button>
                        <button className="abtn abtn--bad abtn--sm" type="button" disabled={disabled} onClick={() => void reject(account)}>
                          Отклонить
                        </button>
                      </>
                    ) : (
                      <span className={`arow-stamp${account.status === "rejected" ? " arow-stamp--bad" : ""}`}>
                        {account.status === "approved" ? "Подтверждён" : "Отклонена"}
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
        {notice ? <DemoNote>{notice}</DemoNote> : null}
      </div>

      <aside className="apps-side">
        <section className="pnl">
          <div className="pnl-head">
            <div>
              <div className="pnl-eyebrow">Проверка</div>
              <h2 className="pnl-title">Что смотреть</h2>
            </div>
          </div>
          <div className="pnl-body">
            <ol className="checks">
              <li>
                <b>01</b>
                <span>
                  Сверьте <strong>имя и фамилию</strong> с заявкой — их увидит организатор в сетке.
                </span>
              </li>
              <li>
                <b>02</b>
                <span>
                  Задайте <strong>стартовую категорию</strong>. После подтверждения игрок сможет входить в кабинет.
                </span>
              </li>
              <li>
                <b>03</b>
                <span>Если есть заготовка с тем же ФИО, свяжите её, чтобы сохранить турниры и рейтинг.</span>
              </li>
            </ol>
          </div>
        </section>
        <section className="pnl">
          <div className="pnl-head">
            <div>
              <div className="pnl-eyebrow">Сейчас</div>
              <h2 className="pnl-title">Очередь</h2>
            </div>
          </div>
          <div className="pnl-body">
            <div className="wk">
              <div>
                <b className="is-warn">{pending.length}</b>
                <span>новых</span>
              </div>
              <div>
                <b className="is-ok">{approved.length}</b>
                <span>подтверждено</span>
              </div>
              <div>
                <b>{rejected.length}</b>
                <span>отклонено</span>
              </div>
              <div>
                <b className="is-cyan">{placeholders.length}</b>
                <span>заготовок</span>
              </div>
            </div>
          </div>
        </section>
      </aside>
    </div>
  );
}
