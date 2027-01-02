import { connection } from "next/server";
import { EmailConfirmBanner } from "@/components/layout/EmailConfirmBanner";
import { OtlaChrome } from "@/components/otla/OtlaChrome";
import { loadPublicCategories } from "@/lib/data";
import { ToastProvider } from "@/components/motion/Toast";
import { TipProvider } from "@/components/tips/TipKit";
import { PublicSwitchHider } from "@/components/PublicSwitchHider";
import { TournamentMediaSync } from "@/components/TournamentMediaSync";
import { isWinterThemeActive, resolveWinterNow } from "@/lib/winter-theme";
import "@/styles/otla-public.css";
import "@/styles/otla-public-extra.css";
import "@/styles/otla-public-durable.css";
import "@/styles/otla-public-layout.css";
import "@/styles/otla-winter.css";
import "@/styles/otla-public-tenista.css";
import "@/styles/otla-public-tilt.css";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const winter = isWinterThemeActive(resolveWinterNow());
  const registerCategories = await loadPublicCategories();
  return (
    <ToastProvider>
      <TipProvider>
        <OtlaChrome registerCategories={registerCategories} winter={winter}>
          <EmailConfirmBanner />
          <PublicSwitchHider />
          <TournamentMediaSync />
          <main id="main">{children}</main>

        </OtlaChrome>
      </TipProvider>
    </ToastProvider>
  );
}
