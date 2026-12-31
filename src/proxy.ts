import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_REFRESH_AFTER,
  sessionCookieOptions,
  signSession,
  verifySession,
} from "@/lib/session-token";

// Coarse gate only. Real authorization is requireRole() inside every page/layout/server action.
const OWNER_ONLY = ["/admin/inventory", "/admin/recipes", "/admin/settings", "/admin/menu"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === "/admin/login";
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session && !isLoginPage) {
    const res = NextResponse.redirect(new URL("/admin/login", request.url));
    if (request.cookies.has(SESSION_COOKIE)) {
      res.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
    }
    return res;
  }

  if (session && isLoginPage) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  if (session?.role === "operator" && OWNER_ONLY.some((p) => pathname.startsWith(p))) {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");

  // sliding expiry for installed-PWA use
  if (session && Math.floor(Date.now() / 1000) - session.iat > SESSION_REFRESH_AFTER) {
    response.cookies.set(SESSION_COOKIE, await signSession(session.role), sessionCookieOptions());
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
