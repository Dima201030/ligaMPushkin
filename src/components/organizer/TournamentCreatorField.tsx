"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchClubMembers } from "@/lib/api/club-members";

export type CreatorOption = {
  id: string;
  label: string;
};

export function TournamentCreatorField({
  value,
  onChange,
  clubSlug,
  baseOptions,
}: {
  value: string;
  onChange: (next: string) => void;
  clubSlug?: string;
  /** Always-available choices (current user, existing creator). */
  baseOptions: CreatorOption[];
}) {
  const [clubOptions, setClubOptions] = useState<CreatorOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    const slug = clubSlug?.trim();
    if (!slug) {
      setClubOptions([]);
      return;
    }
    fetchClubMembers({ status: "active", clubSlug: slug })
      .then((members) => {
        if (cancelled) return;
        const next = members
          .filter((member) => member.role === "owner" || member.role === "organizer")
          .map((member) => ({
            id: member.userId,
            label: `${member.firstName} ${member.lastName}`.trim() || member.email,
          }));
        setClubOptions(next);
      })
      .catch(() => {
        if (!cancelled) setClubOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [clubSlug]);

  const options = useMemo(() => {
    const byId = new Map<string, CreatorOption>();
    for (const item of [...baseOptions, ...clubOptions]) {
      if (!item.id) continue;
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    return Array.from(byId.values()).sort((a, b) => a.label.localeCompare(b.label, "ru"));
  }, [baseOptions, clubOptions]);

  return (
    <label className="block">
      <span className="field-label">
        Создатель (организатор турнира){" "}
        <span className="normal-case tracking-normal text-ink-faint">— необязательно</span>
      </span>
      <select className="field" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Не указан</option>
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      <span className="mt-1 block text-[0.62rem] text-ink-faint">
        Показывается на карточке турнира. Можно оставить пустым или сменить позже.
      </span>
    </label>
  );
}
