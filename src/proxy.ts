import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  if (process.env.NEXT_PUBLIC_LOCAL_BYPASS_AUTH === "true") {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;

  // Protected Routes requiring authentication
  const isProtectedRoute =
    pathname.startsWith("/audit/") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/tribunal");

  // Read Better Auth session token cookie
  const sessionToken =
    request.cookies.get("better-auth.session_token")?.value ||
    request.cookies.get("__Secure-better-auth.session_token")?.value;

  // If attempting to access protected routes without a session
  if (isProtectedRoute && !sessionToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Note: Do NOT redirect away from /login or /register based purely on cookie presence.
  // A stale, expired, or rotated-secret cookie cannot be verified in Edge proxy and would trap
  // users in a login lockout loop and break the "Switch Account" button.
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/tribunal/:path*",
    "/tribunal",
    "/audit/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
