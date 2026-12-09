import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/auth";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/students",
  "/instructors",
  "/batches",
  "/attendance",
  "/timetable",
  "/enquiries",
  "/events",
  "/progress",
  "/announcements",
  "/gallery",
  "/reports",
  "/settings",
  "/portal",
];

const OWNER_ONLY_PREFIXES = ["/settings", "/reports", "/enquiries"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const session = await verifySessionToken(token);
  if (!session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete(SESSION_COOKIE);
    return res;
  }

  if (session.role === "PARENT_STUDENT" && !pathname.startsWith("/portal")) {
    return NextResponse.redirect(new URL("/portal", request.url));
  }

  if (
    session.role === "INSTRUCTOR" &&
    OWNER_ONLY_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/students/:path*",
    "/instructors/:path*",
    "/batches/:path*",
    "/attendance/:path*",
    "/timetable/:path*",
    "/enquiries/:path*",
    "/events/:path*",
    "/progress/:path*",
    "/announcements/:path*",
    "/gallery/:path*",
    "/reports/:path*",
    "/settings/:path*",
    "/portal/:path*",
  ],
};
