import type { Metadata } from "next";
import Link from "next/link";
import { AuditBoard } from "@/components/organizer/AuditBoard";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { fetchOrganizerAuditLogs, type OrganizerAuditLogs } from "@/lib/api/organizer-audit";
import { ApiError } from "@/lib/api/client";
import { CLUB } from "@/lib/domain";
import { requireCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = {
  title: "Журнал действий",
  description: `Журнал действий организаторов на платформе ${CLUB.productName}.`,
};

export default async function OrganizerAuditPage() {
  await requireCapabilitySession("audit");

  let logs: OrganizerAuditLogs | null = null;
  let loadError: string | null = null;
  try {
    logs = await fetchOrganizerAuditLogs({ limit: 100 });
  } catch (error) {
    if (error instanceof ApiError) {
      loadError = error.message;
    } else {
      loadError = "Не удалось загрузить журнал";
    }
  }

  const clubLabel = logs?.clubName || logs?.clubSlug || CLUB.productName;

  return (
    <>
      <OrganizerHeader
        eyebrow={`${clubLabel} · журнал действий`}
        title="Журнал действий"
        description="Кто, что и когда менял в кабинете: заявки, турниры, сетка, счёт, рейтинг и доступы. Записи не редактируются."
        actions={
          <Link href="/organizer/admins" className="abtn">
            Доступы
          </Link>
        }
      />

      {loadError || !logs ? (
        <Panel title="Данные недоступны">
          <p className="org-empty">{loadError ?? "Нет данных."}</p>
        </Panel>
      ) : (
        <div className="jnl-grid">
          <AuditBoard items={logs.items} total={logs.total} />
          <aside className="jnl-side">
            <section className="pnl">
              <div className="pnl-head">
                <div>
                  <div className="pnl-eyebrow">Срез</div>
                  <h2 className="pnl-title">Записи клуба</h2>
                </div>
              </div>
              <div className="pnl-body">
                <p className="ahead-desc">
                  Всего записей: {logs.total}. На экране последние {logs.items.length}.
                </p>
              </div>
            </section>
          </aside>
        </div>
      )}
    </>
  );
}
