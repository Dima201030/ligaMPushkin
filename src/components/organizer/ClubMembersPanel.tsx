"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Loader2, Trash2, UserPlus } from "lucide-react";
import { emitLive, LIVE_MEMBERS } from "@/lib/live-ui";
import { OwnerElementSwitch } from "./OwnerElementSwitch";
import { Switchable } from "./Switchable";
import {
  addClubMember,
  deleteClubMember,
  type ClubMember,
} from "@/lib/api/club-members";
import { cn } from "@/lib/utils";
import { MiniLabel, Panel } from "./OrganizerUI";

const STATUS_LABEL: Record<string, string> = {
  active: "активен",
  invited: "приглашён",
  blocked: "заблокирован",
  left: "вышел",
};

function isLastActiveOwner(member: ClubMember, members: ClubMember[]): boolean {
  if (member.role !== "owner" || member.status !== "active") return false;
  const owners = members.filter((item) => item.role === "owner" && item.status === "active");
  return owners.length <= 1;
}

export function InviteMemberForm({ clubSlug }: { clubSlug?: string }) {
  const [email, setEmail] = useState("");
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [okMessage, setOkMessage] = useState<string | null>(null);

  const emailError = useMemo(() => {
    const value = email.trim();
    if (!value.includes("@")) return "Укажите email";
    return null;
  }, [email]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);
    setSubmitError(null);
    setOkMessage(null);
    if (emailError) return;

    setBusy(true);
    const result = await addClubMember({
      email: email.trim().toLowerCase(),
      role: "player",
      status: "active",
      clubSlug,
    });
    setBusy(false);

    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    setOkMessage(
      result.created
        ? `${result.member.email} добавлен в клуб. Права задаются тумблерами в карточке игрока.`
        : `${result.member.email}: членство обновлено. Права по-прежнему задаются тумблерами.`,
    );
    setEmail("");
    setAttempted(false);
    emitLive(LIVE_MEMBERS, result.member);
  }

  return (
    <Panel
      title="Добавить участника"
      description="Добавляет членство в клубе. Это не создаёт аккаунт OTLA и не выдаёт права: доступ решается тумблерами у человека."
    >
      <form onSubmit={submit} className="max-w-xl space-y-5 py-2" noValidate>
        <label className="block">
          <span className="field-label">Email</span>
          <input
            className={cn("field", attempted && emailError && "border-negative")}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="player@example.com"
            autoComplete="email"
            disabled={busy}
            required
          />
          {attempted && emailError ? (
            <p className="mt-1.5 text-[0.7rem] text-negative">{emailError}</p>
          ) : null}
        </label>

        {submitError ? (
          <p
            role="alert"
            className="flex items-start gap-2 border border-negative/30 bg-negative/5 px-3 py-2.5 text-[0.78rem] text-negative"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {submitError}
          </p>
        ) : null}
        {okMessage ? (
          <p role="status" className="text-[0.78rem] text-positive">
            {okMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="submit" className="btn btn-primary" disabled={busy || (attempted && Boolean(emailError))}>
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="size-4" aria-hidden="true" />
            )}
            Добавить
          </button>
          <MiniLabel>Членство в клубе</MiniLabel>
        </div>
      </form>
    </Panel>
  );
}

export function MembersTable({
  members,
  clubSlug,
  canEraseAccounts = false,
}: {
  members: ClubMember[];
  clubSlug?: string;
  canEraseAccounts?: boolean;
}) {
  const [rows, setRows] = useState(members);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [okMessage, setOkMessage] = useState<string | null>(null);

  useEffect(() => {
    setRows(members);
  }, [members]);

  useEffect(() => {
    const onMember = (event: Event) => {
      const member = (event as CustomEvent<ClubMember>).detail;
      if (!member?.id) return;
      setRows((current) => (current.some((item) => item.id === member.id) ? current.map((item) => (item.id === member.id ? member : item)) : [...current, member]));
    };
    window.addEventListener(LIVE_MEMBERS, onMember);
    return () => window.removeEventListener(LIVE_MEMBERS, onMember);
  }, []);

  const visible = useMemo(
    () => rows.filter((member) => member.status !== "left"),
    [rows],
  );

  async function removeMember(member: ClubMember) {
    if (!canEraseAccounts) {
      setError("Удаление с обезличиванием доступно только при включённом тумблере «Сброс и удаление»");
      return;
    }
    if (isLastActiveOwner(member, rows)) {
      setError("Нельзя удалить последнего владельца клуба");
      return;
    }
    const label = `${member.firstName} ${member.lastName}`.trim() || member.email;
    if (
      !window.confirm(
        `Удалить ${label} (${member.email})?\n\nАккаунт будет обезличен («Удалённый аккаунт»): исчезнет из участников, рейтинга, игроков/проверки и активных заявок на турниры. Вход станет недоступен.`,
      )
    ) {
      return;
    }

    setError(null);
    setOkMessage(null);
    setBusyId(member.id);
    const result = await deleteClubMember(member.id, { clubSlug });
    setBusyId(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setRows((current) => current.filter((item) => item.id !== member.id));
    setOkMessage(
      result.accountErased
        ? `${label} удалён: аккаунт обезличен во всех списках.`
        : `${label} убран из клуба (организаторский аккаунт сохранён).`,
    );
  }

  return (
    <Panel
      title="Участники клуба"
      description={
        canEraseAccounts
          ? "Членство в клубе. Права человека — тумблеры в карточке игрока. Последнего владельца снять нельзя."
          : "Членство в клубе. Права человека — тумблеры в карточке игрока."
      }
    >
      {error ? (
        <p role="alert" className="mb-3 text-[0.78rem] text-negative">
          {error}
        </p>
      ) : null}
      {okMessage ? (
        <p role="status" className="mb-3 text-[0.78rem] text-positive">
          {okMessage}
        </p>
      ) : null}
      {visible.length === 0 ? (
        <p className="py-6 text-sm text-ink-muted">Пока нет участников в этом клубе.</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {visible.map((member) => {
            const busy = busyId === member.id;
            const lastOwner = isLastActiveOwner(member, rows);
            return (
              <Switchable kind="member" itemKey={member.id} key={member.id}>
              <li
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="min-w-0">
                  <p className="text-[0.95rem] font-medium text-ink">
                    {member.firstName} {member.lastName}
                  </p>
                  <p className="mt-1 text-[0.72rem] text-ink-muted">{member.email}</p>
                  <p className="mt-1 text-[0.62rem] uppercase tracking-[0.14em] text-ink-faint">
                    {STATUS_LABEL[member.status] ?? member.status}
                    {lastOwner ? " · единственный владелец" : ""}
                  </p>
                </div>
                {canEraseAccounts ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busy || lastOwner}
                    title={lastOwner ? "Нельзя удалить последнего владельца" : "Удалить аккаунт из клуба и платформы"}
                    onClick={() => removeMember(member)}
                  >
                    {busy ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    )}
                    Удалить
                  </button>
                ) : null}
                <OwnerElementSwitch
                  kind="member"
                  itemKey={member.id}
                  label={`${member.firstName} ${member.lastName}`.trim() || member.email}
                />
              </li>
              </Switchable>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
