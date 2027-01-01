import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsBoard } from "@/components/organizer/AnalyticsBoard";
import { OrganizerHeader, Panel } from "@/components/organizer/OrganizerUI";
import { fetchOrganizerAnalyticsSummary, type OrganizerAnalyticsSummary } from "@/lib/api/organizer-analytics";
import { ApiError } from "@/lib/api/client";
import { CLUB } from "@/lib/domain";
import { SeasonYear } from "@/components/SeasonYear";
import { requireCapabilitySession } from "@/lib/organizer-access";

export const metadata: Metadata = {
  title: "Аналитика",
  description: `Сводка по клубу на платформе ${CLUB.productName}.`,
};

export default async function OrganizerAnalyticsPage() {
  await requireCapabilitySession("analytics");

  let summary: OrganizerAnalyticsSummary | null = null;
  let loadError: string | null = null;
  try {
    summary = await fetchOrganizerAnalyticsSummary();
  } catch (error) {
    if (error instanceof ApiError) {
      loadError = error.message;
    } else {
      loadError = "Не удалось загрузить аналитику";
    }
  }

  const clubLabel = summary?.clubName || summary?.clubSlug || CLUB.productName;

  return (
    <>
      <OrganizerHeader
        eyebrow={<>Владелец · {clubLabel} · сезон <SeasonYear /></>}
        title="Сезон в цифрах"
        description="Сводка по игрокам, турнирам, заявкам и матчам. Доступна только владельцу платформы."
        actions={
          <Link href="/organizer/audit" className="abtn">
            Журнал действий
          </Link>
        }
      />

      {loadError || !summary ? (
        <Panel title="Данные недоступны">
          <p className="org-empty">{loadError ?? "Нет данных."}</p>
        </Panel>
      ) : (
        <>
          <div className="statline">
            <div className="stat">
              <span className="stat-k">Турниров</span>
              <span className="stat-v">{summary.tournaments.total}</span>
              <span className="stat-h">активных: {summary.tournaments.activeNonTerminal}</span>
            </div>
            <div className="stat">
              <span className="stat-k">Матчей сыграно</span>
              <span className="stat-v">{summary.matches.completed}</span>
              <span className="stat-h">открытых: {summary.matches.openPlayable}</span>
            </div>
            <div className="stat">
              <span className="stat-k">Игроки</span>
              <span className="stat-v">{summary.players.approvedActive}</span>
              <span className="stat-h">подтверждённые активные</span>
            </div>
            <div className="stat">
              <span className="stat-k">Заявки на вход</span>
              <span className="stat-v">{summary.players.pendingApplications}</span>
              <span className="stat-h">ждут подтверждения</span>
            </div>
          </div>
          <AnalyticsBoard summary={summary} />
        </>
      )}
    </>
  );
}
