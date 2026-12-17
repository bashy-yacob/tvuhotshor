// An early, cheap check only: without a session cookie, /admin pages go straight to the login.
// The real check is requireAdmin() in every dashboard page and server action (spec 6.0).
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE } from "@/lib/auth/cookies";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login" || request.cookies.has(COOKIE.session)) return NextResponse.next();
  // A server action expects a reply in its own format, not a login page: let it reach
  // requireAdmin(), which refuses it and sends the browser to the login the right way.
  if (request.method === "POST" && request.headers.has("next-action")) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
