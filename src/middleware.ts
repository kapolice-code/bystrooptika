import { NextResponse, type NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  verifyUserSession,
  USER_SESSION_COOKIE,
} from "@/lib/user-session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminArea = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (!isAdminArea) return NextResponse.next();

  if (pathname === "/admin/login") {
    const from = request.nextUrl.searchParams.get("from");
    const target = from?.startsWith("/admin") ? from : "/admin";
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", target);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/api/admin/login") {
    return NextResponse.next();
  }

  const adminToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (await verifySessionToken(adminToken)) {
    return NextResponse.next();
  }

  const userToken = request.cookies.get(USER_SESSION_COOKIE)?.value;
  const userSession = await verifyUserSession(userToken);
  if (userSession?.isAdmin) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/admin")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL(userSession ? "/" : "/login", request.url);
  if (!userSession) {
    loginUrl.searchParams.set("from", pathname);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
