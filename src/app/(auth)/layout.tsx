import Link from "next/link";
import { headers } from "next/headers";
import { OtlaMark } from "@/components/otla/icons";
import { isAdminOtlaHost } from "@/lib/hosts";
import "@/styles/otla-public.css";
import "@/styles/otla-public-extra.css";
import "@/styles/otla-public-durable.css";
import "@/styles/otla-public-tenista.css";
import "@/styles/otla-public-tilt.css";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  const publicLook = !isAdminOtlaHost(host);
  return (
    <div className={`otla-site otla-auth-page${publicLook ? " is-light" : ""}`}>
      {publicLook ? (
        <figure className="auth-shot" aria-hidden="true">
          <img src="/otla/img/racket.webp" alt="" />
        </figure>
      ) : null}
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
