"use client";

import { useCallback, useEffect, useState } from "react";
import { GitMerge, Link2, Phone, Search, X } from "lucide-react";
import {
  enqueueIdentityConflict,
  identityConflictReasonLabel,
  identityConflictStatusLabel,
  linkIdentityByEmail,
  listIdentityConflicts,
  lookupIdentityByEmail,
  lookupIdentityPhoneHint,
  resolveIdentityConflict,
  type IdentityByEmailResult,
  type IdentityMergeConflict,
  type IdentityPhoneHintCandidate,
} from "@/lib/api/organizer-identity";
import { cn } from "@/lib/utils";
import { DemoNote, Panel } from "./OrganizerUI";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { useSwitchLive } from "./OwnerSwitchProvider";

function formatMoscow(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function IdentityMergePanel() {
  const [conflicts, setConflicts] = useState<IdentityMergeConflict[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const live = useSwitchLive();
  const visibleConflicts = conflicts.filter((row) => !live.isHidden("identity_conflict", row.id));

  const [email, setEmail] = useState("");
  const [providerUid, setProviderUid] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [forceLink, setForceLink] = useState(false);
  const [lookup, setLookup] = useState<IdentityByEmailResult | null>(null);

  const [phone, setPhone] = useState("");
  const [phoneHints, setPhoneHints] = useState<IdentityPhoneHintCandidate[]>([]);
  const [phoneKey, setPhoneKey] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoadState("loading");
    try {
      const rows = await listIdentityConflicts("open");
      setConflicts(rows);
      setLoadState("ready");
    } catch {
      setLoadState("error");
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

  async function onLookupEmail() {
    setNotice(null);
    setLookup(null);
    const result = await lookupIdentityByEmail(email);
    if (!result.ok) {
      setNotice(result.error);
      return;
    }
    setLookup(result.result);
    if (result.result.user) {
      setNotice(`Найден: ${result.result.user.lastName} ${result.result.user.firstName}`);
    } else {
      setNotice("В Postgres нет пользователя с таким email");
    }
  }

  async function onLinkByEmail() {
    setNotice(null);
    setBusyId("link");
    const result = await linkIdentityByEmail({
      providerUid,
      email,
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      force: forceLink,
    });
    setBusyId(null);
    if (!result.ok) {
      setNotice(result.error);
      if (result.conflict) {
        await refresh();
      }
      return;
    }
    setNotice(result.created ? "Связь создана" : "Связь уже существовала");
    setForceLink(false);
    await refresh();
  }

  async function onPhoneHint() {
    setNotice(null);
    setPhoneHints([]);
    setPhoneKey(null);
    const result = await lookupIdentityPhoneHint(phone);
    if (!result.ok) {
      setNotice(result.error);
      return;
    }
    setPhoneKey(result.phoneKey);
    setPhoneHints(result.candidates);
    setNotice(
      result.candidates.length === 0
        ? "Подсказок по телефону нет (автосвязь отключена)"
        : `Найдено подсказок: ${result.candidates.length}. Телефон не связывает аккаунты автоматически.`,
    );
  }

  async function enqueueFromPhoneHint(candidate: IdentityPhoneHintCandidate) {
    if (!providerUid.trim()) {
      setNotice("Укажите Firebase UID, чтобы поставить конфликт в очередь");
      return;
    }
    setBusyId(candidate.id);
    const result = await enqueueIdentityConflict({
      reason: "phone_hint",
      providerUid,
      email: candidate.email || email || undefined,
      firstName: candidate.firstName,
      lastName: candidate.lastName,
      phone,
      candidateUserId: candidate.id,
      note: "Подсказка по телефону — без автосвязи",
    });
    setBusyId(null);
    if (!result.ok) {
      setNotice(result.error);
      return;
    }
    setNotice(result.created ? "Конфликт добавлен в очередь" : "Такой конфликт уже в очереди");
    await refresh();
  }

  async function onResolve(conflict: IdentityMergeConflict, action: "link" | "dismiss") {
    setBusyId(conflict.id);
    const result = await resolveIdentityConflict(conflict.id, {
      action,
      userId: conflict.candidateUserId,
    });
    setBusyId(null);
    if (!result.ok) {
      setNotice(result.error);
      return;
    }
    setNotice(action === "link" ? "Связь создана, конфликт закрыт" : "Конфликт отклонён");
    await refresh();
  }

  return (
    <div className="space-y-7">
      <DemoNote>
        Слияние только по email. Firebase UID пишется в связи для аудита и миграции данных, не для
        входа. Телефон — только подсказка, без автосвязи.
      </DemoNote>

      {notice ? (
        <p className="border-y border-rule py-3 text-[0.78rem] text-ink" role="status">
          {notice}
        </p>
      ) : null}

      <Panel
        title="Связь по email"
        description="Найдите аккаунт в Postgres и привяжите Firebase UID. При расхождении ФИО конфликт уйдёт в очередь."
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">Email</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
              Firebase UID
            </span>
            <input
              className="input"
              value={providerUid}
              onChange={(e) => setProviderUid(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
              Имя (из Firebase, опционально)
            </span>
            <input
              className="input"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
              Фамилия (из Firebase, опционально)
            </span>
            <input
              className="input"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              autoComplete="off"
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void onLookupEmail()}
            disabled={!email.trim() || busyId !== null}
          >
            <Search className="size-3.5" aria-hidden="true" />
            Найти
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => void onLinkByEmail()}
            disabled={!email.trim() || !providerUid.trim() || busyId !== null}
          >
            <Link2 className="size-3.5" aria-hidden="true" />
            Связать
          </button>
          <label className="inline-flex items-center gap-2 text-[0.72rem] text-ink-soft">
            <input
              type="checkbox"
              checked={forceLink}
              onChange={(e) => setForceLink(e.target.checked)}
            />
            Игнорировать конфликт ФИО
          </label>
        </div>
        {lookup?.user ? (
          <p className="mt-4 text-[0.72rem] text-ink-muted">
            Кандидат: {lookup.user.lastName} {lookup.user.firstName} · {lookup.user.email} ·{" "}
            {lookup.user.status}
            {lookup.links.length > 0
              ? ` · связей: ${lookup.links.length}`
              : " · связей пока нет"}
          </p>
        ) : null}
      </Panel>

      <Panel
        title="Подсказка по телефону"
        description="Показывает возможных игроков клуба. Не создаёт связь — только очередь или ручной разбор."
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[220px] flex-1 space-y-1.5">
            <span className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-muted">
              Телефон
            </span>
            <input
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="off"
            />
          </label>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => void onPhoneHint()}
            disabled={!phone.trim() || busyId !== null}
          >
            <Phone className="size-3.5" aria-hidden="true" />
            Найти подсказки
          </button>
        </div>
        {phoneKey ? (
          <p className="mt-3 text-[0.62rem] uppercase tracking-[0.1em] text-ink-muted">
            Ключ: {phoneKey} · автосвязь выключена
          </p>
        ) : null}
        {phoneHints.length > 0 ? (
          <ul className="mt-4 divide-y divide-rule border-y border-rule">
            {phoneHints.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="text-[0.78rem] text-ink">
                  <span className="block">
                    {row.lastName} {row.firstName}
                    {row.isPlaceholder ? " · заготовка" : ""}
                  </span>
                  <span className="mt-0.5 block text-[0.62rem] uppercase tracking-[0.08em] text-ink-muted">
                    {row.email || "без email"} · {row.userStatus}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busyId === row.id}
                  onClick={() => void enqueueFromPhoneHint(row)}
                >
                  В очередь
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>

      <Panel
        title="Очередь конфликтов"
        description="Ручной разбор неоднозначных ФИО и телефонных подсказок."
        flush
      >
        {loadState === "loading" ? (
          <p className="px-5 py-6 text-[0.78rem] text-ink-muted">Загрузка…</p>
        ) : loadState === "error" ? (
          <p className="px-5 py-6 text-[0.78rem] text-negative">
            Не удалось загрузить очередь. Проверьте API и права организатора.
          </p>
        ) : visibleConflicts.length === 0 ? (
          <div className="flex items-start gap-3 px-5 py-6 text-[0.78rem] text-ink-muted">
            <GitMerge className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>Открытых конфликтов нет.</p>
          </div>
        ) : (
          <>
          <div className="hidden overflow-x-auto md:block">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th>Причина</th>
                  <th>Внешний UID</th>
                  <th>Предложено</th>
                  <th>Кандидат</th>
                  <th>Когда</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleConflicts.map((row) => (
                  <tr key={row.id}>
                    <td className="text-[0.72rem]">
                      <span className="block text-ink">{identityConflictReasonLabel(row.reason)}</span>
                      <span className="mt-0.5 block text-[0.62rem] uppercase tracking-[0.08em] text-ink-muted">
                        {identityConflictStatusLabel(row.status)}
                      </span>
                    </td>
                    <td className="max-w-[140px] truncate font-mono text-[0.68rem] text-ink-soft">
                      {row.providerUid}
                    </td>
                    <td className="text-[0.72rem] text-ink">
                      <span className="block">
                        {[row.proposedLastName, row.proposedFirstName].filter(Boolean).join(" ") ||
                          "—"}
                      </span>
                      <span className="mt-0.5 block text-[0.62rem] text-ink-muted">
                        {row.email || "без email"}
                      </span>
                    </td>
                    <td className="font-mono text-[0.62rem] text-ink-muted">
                      {row.candidateUserId ? row.candidateUserId.slice(0, 8) : "—"}
                    </td>
                    <td className="whitespace-nowrap text-[0.68rem] text-ink-muted">
                      {formatMoscow(row.createdAt)}
                    </td>
                    <td>
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyId === row.id || !row.candidateUserId}
                          onClick={() => void onResolve(row, "link")}
                        >
                          Связать
                        </button>
                        <button
                          type="button"
                          className={cn("btn btn-secondary btn-sm")}
                          disabled={busyId === row.id}
                          onClick={() => void onResolve(row, "dismiss")}
                        >
                          <X className="size-3.5" aria-hidden="true" />
                          Отклонить
                        </button>
                        <OwnerElementSwitch kind="identity_conflict" itemKey={row.id} label={row.email || row.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-divider md:hidden">
            {visibleConflicts.map((row) => (
              <li key={row.id} className="px-1 py-4">
                <p className="text-[0.62rem] uppercase tracking-[0.12em] text-ink-faint">
                  {formatMoscow(row.createdAt)}
                </p>
                <p className="mt-1.5 text-[0.9rem] font-medium text-ink">
                  {identityConflictReasonLabel(row.reason)}
                </p>
                <p className="mt-1 text-[0.62rem] uppercase tracking-[0.08em] text-ink-muted">
                  {identityConflictStatusLabel(row.status)}
                </p>
                <p className="mt-3 text-[0.78rem] text-ink">
                  {[row.proposedLastName, row.proposedFirstName].filter(Boolean).join(" ") || "—"}
                </p>
                <p className="mt-0.5 text-[0.66rem] text-ink-muted">{row.email || "без email"}</p>
                <p className="mt-2 truncate font-mono text-[0.66rem] text-ink-soft">
                  UID {row.providerUid}
                </p>
                <p className="mt-1 font-mono text-[0.62rem] text-ink-muted">
                  Кандидат {row.candidateUserId ? row.candidateUserId.slice(0, 8) : "—"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === row.id || !row.candidateUserId}
                    onClick={() => void onResolve(row, "link")}
                  >
                    Связать
                  </button>
                  <button
                    type="button"
                    className={cn("btn btn-secondary btn-sm")}
                    disabled={busyId === row.id}
                    onClick={() => void onResolve(row, "dismiss")}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    Отклонить
                  </button>
                </div>
              </li>
            ))}
          </ul>
          </>
        )}
      </Panel>
    </div>
  );
}
