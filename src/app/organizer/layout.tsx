import type { Metadata } from "next";
import { EmailConfirmBanner } from "@/components/layout/EmailConfirmBanner";
import { OrganizerNav } from "@/components/organizer/OrganizerNav";
import { CLUB } from "@/lib/domain";
import { requireOrganizerSession } from "@/lib/organizer-access";
import { ToastProvider } from "@/components/motion/Toast";
import { TipProvider } from "@/components/tips/TipKit";
import { SmoothScroll } from "@/components/motion/SmoothScroll";

export const metadata: Metadata = {
  title: {
    default: "Кабинет организатора",
    template: `%s · Организатор ${CLUB.leagueName}`,
  },
  description: `Управление турнирами, игроками, матчами и рейтингом ${CLUB.leagueName}.`,
};

export default async function OrganizerLayout({ children }: { children: React.ReactNode }) {
  const session = await requireOrganizerSession();

  return (
    <ToastProvider>
      <TipProvider>
        <div className="league-organizer otla-dark page-shell-transition min-h-dvh bg-canvas lg:grid lg:grid-cols-[264px_minmax(0,1fr)] print:block print:bg-white">
          <OrganizerNav
            organizerName={`${session.user.firstName} ${session.user.lastName}`}
            organizerEmail={session.user.email}
            capabilities={session.capabilities}
            canEditCapabilities={session.canEditCapabilities}
          />
          <div className="min-w-0">
            <div className="print:hidden">
              <EmailConfirmBanner />
            </div>
            {children}
          </div>
        </div>
        <SmoothScroll />
      </TipProvider>
    </ToastProvider>
  );
}
