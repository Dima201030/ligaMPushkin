import type { Metadata } from "next";
import { EmailConfirmBanner } from "@/components/layout/EmailConfirmBanner";
import { OrganizerShell } from "@/components/organizer/OrganizerShell";
import { CLUB } from "@/lib/domain";
import { requireOrganizerSession } from "@/lib/organizer-access";
import { ToastProvider } from "@/components/motion/Toast";
import { TipProvider } from "@/components/tips/TipKit";
import { hasCapability } from "@/lib/api/auth";
import { listOrganizerApplications } from "@/lib/api/auth";
import { fetchClubs, fetchMyClubs } from "@/lib/api/clubs";
import { fetchOrganizerMatches } from "@/lib/api/matches";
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

  return (
    <ToastProvider>
      <TipProvider>
        <OrganizerShell
          organizerName={`${session.user.firstName} ${session.user.lastName}`.trim() || session.user.email}
          organizerEmail={session.user.email}
          capabilities={session.capabilities}
          canEditCapabilities={session.canEditCapabilities}
          season={CLUB.season}
          clubCount={clubCount}
          pendingApplications={pendingApplications}
          liveMatches={liveMatches}
        >
          <div className="print:hidden">
            <EmailConfirmBanner />
          </div>
          {children}
        </OrganizerShell>
      </TipProvider>
    </ToastProvider>
  );
}
