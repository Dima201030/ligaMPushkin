import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { AuthAside } from "@/components/layout/AuthAside";
import { CLUB } from "@/lib/domain";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-6 md:px-10">
        <header className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="text-xs font-semibold text-ink-muted hover:text-accent">
            На главную
          </Link>
        </header>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">{children}</div>
        </main>
        <footer className="text-[0.65rem] text-ink-faint">
          © 2026 {CLUB.productName} · платформа для организации турниров
        </footer>
      </div>

      <AuthAside />
    </div>
  );
}
