import { EmailConfirmBanner } from "@/components/layout/EmailConfirmBanner";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { RevealObserver } from "@/components/ui/Reveal";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { PullToRefreshHint } from "@/components/motion/PullToRefreshHint";
import { HeroParallax } from "@/components/motion/HeroParallax";
import { ToastProvider } from "@/components/motion/Toast";
import { TipProvider } from "@/components/tips/TipKit";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <TipProvider>
        <div className="league-public otla-dark flex min-h-dvh flex-col lg:flex-row">
          <a href="#main" className="skip-link">
            К содержанию
          </a>
          <SiteHeader />
          <div className="flex min-w-0 flex-1 flex-col">
            <EmailConfirmBanner />
            <PullToRefreshHint />
            <main id="main" className="page-shell-transition flex-1" tabIndex={-1}>
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
        <RevealObserver />
        <SmoothScroll />
        <HeroParallax />
      </TipProvider>
    </ToastProvider>
  );
}
