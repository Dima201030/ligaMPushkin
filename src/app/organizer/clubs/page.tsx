import type { Metadata } from "next";
import Link from "next/link";
import { Building2 } from "lucide-react";
import { CreateClubForm } from "@/components/organizer/CreateClubForm";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { fetchClubs, fetchMyClubs } from "@/lib/api/clubs";
import { hasCapability } from "@/lib/api/auth";
import { CLUB } from "@/lib/domain";
import { requireAnyCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = {
  title: "Клубы",
  description: `Клубы платформы ${CLUB.productName}. Настройки открываются внутри клуба.`,
};

export default async function OrganizerClubsPage() {
  const session = await requireAnyCapabilitySession(["club_settings", "club_members", "create_club"]);
  const memberships = await fetchMyClubs().catch(() => []);
  const catalog =
    hasCapability(session, "any_club") || hasCapability(session, "create_club")
      ? await fetchClubs().catch(() => [])
      : [];

  const clubs = new Map<string, { slug: string; name: string; city?: string }>();
  for (const item of memberships) {
    clubs.set(item.slug, { slug: item.slug, name: item.name });
  }
  for (const item of catalog) {
    clubs.set(item.slug, { slug: item.slug, name: item.name, city: item.city });
  }
  const rows = [...clubs.values()].sort((a, b) => a.name.localeCompare(b.name, "ru"));

  return (
    <>
      <OrganizerHeader
        eyebrow={CLUB.productName}
        title="Клубы"
        description="Откройте клуб, чтобы изменить настройки, корты и состав. Глобальный переключатель клуба не используется — клуб турнира выбирается на карточке."
        actions={
          <Link href="/clubs" className="btn btn-secondary btn-sm">
            Публичный список
          </Link>
        }
      />

      <div className="space-y-10 px-4 py-7 md:px-8 lg:px-10">
        {hasCapability(session, "create_club") ? <CreateClubForm /> : null}

        <Panel title="Клубы" description="Настройки и участники живут внутри выбранного клуба.">
          {rows.length === 0 ? (
            <p className="py-6 text-sm text-ink-muted">Пока нет доступных клубов.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {rows.map((item) => (
                <li key={item.slug} className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[0.95rem] font-medium text-ink">
                      <Building2 className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                      {item.name}
                    </p>
                    <p className="mt-1 text-[0.68rem] uppercase tracking-[0.14em] text-ink-muted">
                      {item.slug}
                      {item.city ? ` · ${item.city}` : ""}
                    </p>
                  </div>
                  <Link href={`/organizer/clubs/${encodeURIComponent(item.slug)}`} className="btn btn-secondary btn-sm">
                    Открыть клуб
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
