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
        <SiteHeader />
        <EmailConfirmBanner />
        <PullToRefreshHint />
        <main className="page-shell-transition flex-1">{children}</main>
        <SiteFooter />
        <RevealObserver />
        <SmoothScroll />
        <HeroParallax />
      </TipProvider>
    </ToastProvider>
  );
}
