import type { Metadata } from "next";
import Link from "next/link";
import { Building2, MapPin } from "lucide-react";
import { PageHeader } from "@/components/ui/Section";
import { fetchClubs } from "@/lib/api/clubs";
import { CLUB } from "@/lib/domain";
import { publicCity } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Клубы",
  description: `Организаторы турниров на платформе ${CLUB.productName}: клубы, академии и сообщества.`,
};

export default async function ClubsPage() {
  const clubs = await fetchClubs({ absolute: true }).catch(() => []);

  return (
    <>
      <PageHeader
        eyebrow={CLUB.productName}
        title="Клубы"
        description="Организаторы взрослых любительских турниров на платформе. Откройте клуб, чтобы увидеть корты и перейти к турнирам."
      >
        <div className="mt-8 border-t border-white/15 pt-5 text-xs text-white/55">
          <span className="font-bold text-white">{clubs.length}</span>{" "}
          {clubs.length === 1 ? "клуб" : clubs.length > 1 && clubs.length < 5 ? "клуба" : "клубов"} в каталоге
        </div>
      </PageHeader>

      <div className="page-shell section">
        {clubs.length === 0 ? (
          <p className="border-y border-line py-16 text-center text-sm text-ink-muted">
            Клубов пока нет.
          </p>
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {clubs.map((club) => (
              <li key={club.id}>
                <Link
                  href={`/clubs/${encodeURIComponent(club.slug)}`}
                  className="flex flex-wrap items-center justify-between gap-4 py-5 transition-colors hover:bg-surface-hover/40"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[1.05rem] font-medium text-ink">
                      <Building2 className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                      {club.name}
                    </p>
                    {publicCity(club.city) ? (
                      <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-muted">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        {publicCity(club.city)}
                      </p>
                    ) : null}
                  </div>
                  <span className="text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-accent">
                    Открыть
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 text-xs leading-relaxed text-ink-muted">
          Хотите проводить турниры на Pairly?{" "}
          <Link href="/about" className="font-semibold text-accent hover:underline">
            Организаторам
          </Link>
          .
        </p>
      </div>
    </>
  );
}
