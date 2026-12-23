import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

const PUBLIC_PAGE_PREFIXES = ["/login", "/bio", "/checkin"];
const PUBLIC_API_PREFIXES = [
  "/api/auth/login",
  "/api/auth/logout",
  "/api/public",
  "/api/media",
];

const CLUB_ONLY_PAGE_PREFIXES = [
  "/students",
  "/attendance",
  "/tuition",
  "/belts",
  "/qr-bio",
];

const CLUB_ONLY_API_PREFIXES = [
  "/api/dashboard",
  "/api/students",
  "/api/attendance",
  "/api/tuition",
  "/api/belts",
  "/api/bio",
];

function isPublicPath(pathname: string): boolean {
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt"
  ) {
    return true;
  }
  if (
    PUBLIC_PAGE_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return true;
  }
  if (
    PUBLIC_API_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    )
  ) {
    return true;
  }
  return false;
}

function isClubOnlyPage(pathname: string): boolean {
  if (pathname === "/") return true;
  return CLUB_ONLY_PAGE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isClubOnlyApi(pathname: string): boolean {
  return CLUB_ONLY_API_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (pathname === "/login") {
    if (session) {
      const dest = session.role === "super_admin" ? "/accounts" : "/";
      return NextResponse.redirect(new URL(dest, request.url));
    }
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để thực hiện thao tác này." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Super Admin chỉ quản lý CLB & Tài khoản Admin, không quản lý nghiệp vụ học viên của từng CLB
  if (session.role === "super_admin") {
    if (isClubOnlyPage(pathname)) {
      return NextResponse.redirect(new URL("/accounts", request.url));
    }
    if (isClubOnlyApi(pathname)) {
      return NextResponse.json(
        {
          error:
            "Tài khoản Super Admin chỉ quản lý Câu lạc bộ & Tài khoản. Vui lòng đăng nhập bằng tài khoản Admin CLB để quản lý học viên.",
        },
        { status: 403 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
