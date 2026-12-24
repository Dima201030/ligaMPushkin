import { EmailConfirmBanner } from "@/components/layout/EmailConfirmBanner";
import { OtlaChrome } from "@/components/otla/OtlaChrome";
import { ToastProvider } from "@/components/motion/Toast";
import { TipProvider } from "@/components/tips/TipKit";
import "@/styles/otla-public.css";
import "@/styles/otla-public-extra.css";
import "@/styles/otla-public-durable.css";
import "@/styles/otla-public-layout.css";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <TipProvider>
        <OtlaChrome>
          <EmailConfirmBanner />
          <main id="main">{children}</main>

        </OtlaChrome>
      </TipProvider>
    </ToastProvider>
  );
}
