// An early, cheap check only: without a session cookie, /admin pages go straight to the login.
// The real check is requireAdmin() in every dashboard page and server action (spec 6.0).
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE } from "@/lib/auth/cookies";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login" || request.cookies.has(COOKIE.session)) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
