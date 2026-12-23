import Link from "next/link";
import { OtlaMark } from "@/components/otla/icons";
import "@/styles/otla-public.css";
import "@/styles/otla-public-extra.css";
import "@/styles/otla-public-durable.css";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="otla-site otla-auth-page">
      <div className="auth-card">
        <div className="eyebrow eyebrow--plain">
          <Link href="/" aria-label="OTLA — на главную" className="brand">
            <OtlaMark />
            <span className="brand-word">OTLA</span>
          </Link>
        </div>
        {children}
        <p className="auth-note">
          <Link href="/">На главную</Link>
        </p>
      </div>
    </div>
  );
}
