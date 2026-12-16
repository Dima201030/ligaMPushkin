import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { serverApiURL } from "@/lib/api/client";
import { CLUB_HEADER, DEFAULT_CLUB_SLUG } from "@/lib/club/tenant";

export const dynamic = "force-dynamic";

function pairlyPublicBase(): string {
  return (
    process.env.NEXT_PUBLIC_PAIRLY_PUBLIC_BASE?.trim().replace(/\/$/, "") ||
    "https://pairly.space"
  );
}

function safeNextPath(raw: string | undefined): string {
  const value = (raw || "").trim();
  if (!value.startsWith("/") || value.startsWith("//")) return "/";
  if (value.includes("://") || value.includes("/api/")) return "/";
  return value;
}

async function issueSsoCode(cookieHeader: string): Promise<string | null> {
  try {
    const response = await fetch(serverApiURL("/auth/sso/issue"), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        [CLUB_HEADER]: DEFAULT_CLUB_SLUG,
        Cookie: cookieHeader,
      },
      body: "{}",
      cache: "no-store",
    });
    if (!response.ok) return null;
    const data = (await response.json().catch(() => null)) as { code?: string } | null;
    return data?.code?.trim() || null;
  } catch {
    return null;
  }
}

/**
 * Logged-in tournaments session → one-time SSO code → pairly.space Set-Cookie.
 * Host-only __Host- cookies cannot span pairly.space ↔ tournaments.pairly.space.
 */
export default async function SsoToPairlyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const jar = await cookies();
  const cookieHeader = jar.getAll().map((item) => `${item.name}=${item.value}`).join("; ");

  if (!cookieHeader) {
    redirect(`/login?next=${encodeURIComponent(`/sso/to-pairly?next=${encodeURIComponent(next)}`)}`);
  }

  const code = await issueSsoCode(cookieHeader);
  if (!code) {
    redirect(`/login?next=${encodeURIComponent(`/sso/to-pairly?next=${encodeURIComponent(next)}`)}`);
  }

  const consume = new URL(`${pairlyPublicBase()}/api/liga/auth/sso/consume`);
  consume.searchParams.set("code", code);
  consume.searchParams.set("next", next);
  redirect(consume.toString());
}
