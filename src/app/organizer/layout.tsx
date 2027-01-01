import type { Metadata } from "next";
import { EmailConfirmBanner } from "@/components/layout/EmailConfirmBanner";
import { OrganizerShell } from "@/components/organizer/OrganizerShell";
import { OwnerSwitchProvider } from "@/components/organizer/OwnerSwitchProvider";
import { TournamentMediaSync } from "@/components/TournamentMediaSync";
import { CLUB } from "@/lib/domain";
import { requireOrganizerSession } from "@/lib/organizer-access";
import { ToastProvider } from "@/components/motion/Toast";
import { TipProvider } from "@/components/tips/TipKit";
import { hasCapability } from "@/lib/api/auth";
import { listOrganizerApplications } from "@/lib/api/auth";
import { fetchClubs, fetchMyClubs } from "@/lib/api/clubs";
import { fetchOrganizerMatches } from "@/lib/api/matches";
import { fetchSwitchState } from "@/lib/api/admin-switches";
import "@/styles/otla-admin.css";
import "@/styles/otla-admin-extra.css";
import "@/styles/otla-admin-durable.css";

export const metadata: Metadata = {
  title: {
    default: "Кабинет организатора",
    template: `%s · Организатор ${CLUB.leagueName}`,
  },
  description: `Управление турнирами, игроками, матчами и рейтингом ${CLUB.leagueName}.`,
};

export default async function OrganizerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireOrganizerSession();
  const [applications, clubs, matches] = await Promise.all([
    hasCapability(session, "applications")
      ? listOrganizerApplications().catch(() => [])
      : Promise.resolve([]),
    hasCapability(session, "any_club") || hasCapability(session, "create_club")
      ? fetchClubs().catch(() => [])
      : fetchMyClubs().catch(() => []),
    fetchOrganizerMatches().catch(() => []),
  ]);
  const pendingApplications = applications.filter((item) => item.status === "pending").length;
  const liveMatches = matches.filter((item) => item.status === "live").length;
  const clubCount = Array.isArray(clubs) ? clubs.length : 0;
  const switchState = await fetchSwitchState().catch(() => ({ disabledTabs: [] as string[], disabled: [] as { kind: string; key: string }[] }));
  const disabledTabs = switchState.disabledTabs.length ? switchState.disabledTabs : (session.disabledTabs ?? []);
  return (
    <ToastProvider>
      <TipProvider>
        <OwnerSwitchProvider
          enabled={session.canEditCapabilities}
          disabledTabs={disabledTabs}
          disabled={switchState.disabled}
        >
        <OrganizerShell
          organizerName={`${session.user.firstName} ${session.user.lastName}`.trim() || session.user.email}
          organizerEmail={session.user.email}
          capabilities={session.capabilities}
          canEditCapabilities={session.canEditCapabilities}
          clubCount={clubCount}
          pendingApplications={pendingApplications}
          liveMatches={liveMatches}
        >
          <TournamentMediaSync />
          <div className="print:hidden">
            <EmailConfirmBanner />
          </div>
          {children}
        </OrganizerShell>
        </OwnerSwitchProvider>
      </TipProvider>
    </ToastProvider>
  );
}
