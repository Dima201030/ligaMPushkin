import { redirect } from "next/navigation";
import {
  canAccessOrganizer,
  fetchSession,
  hasClubOrganizerAccess,
  hasAnalyticsAccess,
  hasCapability,
  hasPeopleAdminAccess,
  type MeSession,
  type OrganizerAccess,
} from "@/lib/api/auth";
import { fetchMyClubs, type ClubMembership } from "@/lib/api/clubs";
import { DEFAULT_CLUB_SLUG, normalizeClubSlug } from "@/lib/club/tenant";

export type OrganizerScope = "tournament" | "club" | "admin" | "super";

export async function requireOrganizerSession(): Promise<MeSession> {
  const session = await fetchSession();
  if (!session) {
    redirect("/login?next=/organizer");
  }
  if (!canAccessOrganizer(session)) {
    redirect("/cabinet");
  }
  return session;
}

/** Club content/settings (club organizer+). */
export async function requireClubOrganizerSession(): Promise<MeSession> {
  const session = await requireOrganizerSession();
  if (!hasClubOrganizerAccess(session)) {
    redirect("/organizer");
  }
  return session;
}

/** @deprecated use requireClubOrganizerSession / requirePeopleAdminSession */
export async function requireFullOrganizerSession(): Promise<MeSession> {
  return requireClubOrganizerSession();
}

/** People management (admin / club owner membership / super). */
export async function requirePeopleAdminSession(): Promise<MeSession> {
  const session = await requireOrganizerSession();
  if (!hasPeopleAdminAccess(session)) {
    redirect("/organizer");
  }
  return session;
}

/** Superadmin-only pages (analytics). */
export async function requireSuperOrganizerSession(): Promise<MeSession> {
  const session = await requireOrganizerSession();
  if (!hasAnalyticsAccess(session)) {
    redirect("/organizer");
  }
  return session;
}

export async function requireCapabilitySession(capability: string): Promise<MeSession> {
  const session = await requireOrganizerSession();
  if (!hasCapability(session, capability)) {
    redirect("/organizer");
  }
  return session;
}

export async function requireAnyCapabilitySession(capabilities: string[]): Promise<MeSession> {
  const session = await requireOrganizerSession();
  if (!capabilities.some((item) => hasCapability(session, item))) {
    redirect("/organizer");
  }
  return session;
}

export function organizerAccessLabel(access: OrganizerAccess): string {
  switch (access) {
    case "super":
      return "Супер-админ";
    case "admin":
    case "full":
      return "Администратор";
    case "club":
      return "Организатор клуба";
    case "tournament":
      return "Организатор турниров";
    default:
      return "Без доступа";
  }
}

export type AdminClubOption = {
  slug: string;
  name: string;
  role: string;
};

/** Clubs for settings/members: own organizer/owner memberships, else default slug. */
export async function resolveOrganizerAdminClubs(
  session: MeSession,
  requestedRaw?: string | null,
): Promise<{ clubSlug?: string; clubs: AdminClubOption[]; isClubOwner: boolean }> {
  const memberships = await fetchMyClubs().catch(() => [] as ClubMembership[]);
  const requested = normalizeClubSlug(requestedRaw ?? "");

  let clubs = memberships.map((item) => ({ slug: item.slug, name: item.name, role: item.role }));

  if (clubs.length === 0 && (hasPeopleAdminAccess(session) || hasCapability(session, "any_club"))) {
    clubs = memberships.map((item) => ({ slug: item.slug, name: item.name, role: item.role }));
  }
  if (clubs.length === 0 && hasClubOrganizerAccess(session)) {
    clubs = [{ slug: DEFAULT_CLUB_SLUG, name: DEFAULT_CLUB_SLUG, role: session.clubRole ?? "organizer" }];
  }

  const clubSlug =
    (requested && clubs.some((item) => item.slug === requested) ? requested : null) ||
    clubs.find((item) => item.role === "owner")?.slug ||
    clubs[0]?.slug ||
    undefined;

  const selected = clubs.find((item) => item.slug === clubSlug);
  const isClubOwner =
    hasPeopleAdminAccess(session) ||
    hasCapability(session, "any_club") ||
    selected?.role === "owner" ||
    memberships.some((item) => item.slug === clubSlug && item.role === "owner");

  return { clubSlug, clubs, isClubOwner };
}
