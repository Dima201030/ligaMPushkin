import { EmailConfirmBanner } from "@/components/layout/EmailConfirmBanner";
import { OtlaChrome } from "@/components/otla/OtlaChrome";
import { loadPublicCategories } from "@/lib/data";
import { ToastProvider } from "@/components/motion/Toast";
import { TipProvider } from "@/components/tips/TipKit";
import "@/styles/otla-public.css";
import "@/styles/otla-public-extra.css";
import "@/styles/otla-public-durable.css";
import "@/styles/otla-public-layout.css";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const registerCategories = await loadPublicCategories();
  return (
    <ToastProvider>
      <TipProvider>
        <OtlaChrome registerCategories={registerCategories}>
          <EmailConfirmBanner />
          <main id="main">{children}</main>

        </OtlaChrome>
      </TipProvider>
    </ToastProvider>
  );
}
