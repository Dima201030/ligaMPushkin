import { NextResponse, type NextRequest } from "next/server";
import {
  CLUB_COOKIE,
  DEFAULT_CLUB_SLUG,
  clubHomeRedirectPath,
  isPlatformClubSlug,
  keepsClubQuery,
  stripClubPrefix,
} from "@/lib/club/tenant";
import { PUBLIC_SITE_ORIGIN, isAdminOtlaHost } from "@/lib/hosts";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

function withClubCookie(response: NextResponse, slug: string) {
  const safe = isPlatformClubSlug(slug) ? DEFAULT_CLUB_SLUG : slug;
  response.cookies.set(CLUB_COOKIE, safe, {
    path: "/",
    maxAge: COOKIE_MAX_AGE,
    sameSite: "lax",
  });
  return response;
}

function requestHost(request: NextRequest): string {
  return request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
}

function isCabinetPath(pathname: string): boolean {
  return (
    pathname === "/organizer" ||
    pathname.startsWith("/organizer/") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password" ||
    pathname === "/confirm-email" ||
    pathname.startsWith("/api/") ||
    pathname === "/status"
  );
}

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const { clubSlug, restPath } = stripClubPrefix(pathname);
  const host = requestHost(request);

  if (isAdminOtlaHost(host)) {
    if (restPath === "/") {
      return NextResponse.redirect(new URL("/organizer", request.url), 308);
    }
    if (!isCabinetPath(restPath) && !clubSlug) {
      const target = new URL(restPath + request.nextUrl.search, PUBLIC_SITE_ORIGIN);
      return NextResponse.redirect(target, 308);
    }
  }

  // Club-scoped tournament URLs are first-class routes: club comes from the path
  // for that page only. Do not strip the prefix and do not treat this as a global
  // "current club" switch for the rest of the site.
  if (clubSlug && restPath.startsWith("/tournaments")) {
    if (isPlatformClubSlug(clubSlug)) {
      const url = request.nextUrl.clone();
      url.pathname = restPath;
      return withClubCookie(NextResponse.redirect(url), DEFAULT_CLUB_SLUG);
    }
    return NextResponse.next();
  }

  const clubHome = !isAdminOtlaHost(host) ? clubHomeRedirectPath(pathname) : null;
  if (clubHome) {
    const url = request.nextUrl.clone();
    url.pathname = clubHome;
    return withClubCookie(NextResponse.redirect(url, 308), clubSlug || DEFAULT_CLUB_SLUG);
  }

  // Public pages still ignore ?club= so a query cannot become a site-wide
  // current club. Organizer members/settings and API requests keep ?club=:
  // owners open another club from /organizer/clubs, and EventSource cannot
  // send X-Club-Slug.
  const preserveClubQuery = keepsClubQuery(restPath);
  if (restPath !== pathname || (searchParams.has("club") && !preserveClubQuery)) {
    const url = request.nextUrl.clone();
    url.pathname = restPath;
    if (!preserveClubQuery) url.searchParams.delete("club");
    return withClubCookie(NextResponse.redirect(url), DEFAULT_CLUB_SLUG);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", restPath);
  return withClubCookie(NextResponse.next({ request: { headers: requestHeaders } }), DEFAULT_CLUB_SLUG);
}

export const config = {
  matcher: [
    /*
     * Run on app pages and API proxy paths; skip static assets.
     * basePath is applied by Next outside this matcher.
     */
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
