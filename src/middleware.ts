import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { getSecret } from "@/lib/auth";

const COOKIE_NAME = "sarvacart_session";

const ADMIN_PREFIX = "/admin";
const ADMIN_LOGIN = "/admin/login";
const CUSTOMER_PROTECTED = ["/account", "/checkout", "/cart", "/wishlist", "/orders", "/order-success", "/order-tracking"];
const AUTH_PAGES = ["/login", "/register", "/verify-otp", "/forgot-password", "/reset-password"];

// State-changing methods that require CSRF protection
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// API routes that require CSRF protection
const API_CSRF_PROTECTED = new Set([
  "/api/auth/register",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/verify-otp",
  "/api/auth/resend-otp",
  "/api/auth/forgot-password",
  "/api/auth/reset-password",
  "/api/admin",
  "/api/admin/login",
  "/api/cart",
  "/api/orders",
  "/api/addresses",
  "/api/wishlist",
  "/api/upload",
  "/api/payments",
]);

function getOriginHost(req: NextRequest): string | null {
  const host = req.headers.get("host");
  if (!host) return null;
  const proto = req.headers.get("x-forwarded-proto") || "http";
  return `${proto}://${host}`;
}

function verifyCSRF(req: NextRequest): boolean {
  if (!STATE_CHANGING_METHODS.has(req.method)) return true;

  const url = req.nextUrl;
  // Only protect API routes
  if (!url.pathname.startsWith("/api/")) return true;
  if (!API_CSRF_PROTECTED.has(url.pathname)) return true;

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const expectedOrigin = getOriginHost(req);

  if (!origin && !referer) return false;

  if (origin && expectedOrigin && origin !== expectedOrigin) return false;
  if (referer && expectedOrigin && !referer.startsWith(expectedOrigin)) return false;

  return true;
}

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-XSS-Protection": "1; mode=block",
};

async function getSessionFromRequest(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  let payload: any;
  try {
    const { payload: verified } = await jwtVerify(token, getSecret());
    payload = verified;
  } catch {
    return null;
  }
  const userId = String((payload as any).userId || "");
  const sessionId = String((payload as any).sessionId || "");
  if (!userId || !sessionId) return null;
  const [record] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), eq(sessions.id, sessionId)))
    .limit(1);
  if (!record || record.revokedAt) return null;
  if (record.expiresAt && new Date(record.expiresAt) < new Date()) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user || !user.isActive) return null;
  return { userId: user.id, role: user.role, emailVerified: user.emailVerified, sessionId };
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await getSessionFromRequest(req);

  // CSRF protection for state-changing API requests
  if (!verifyCSRF(req)) {
    return NextResponse.json({ error: "CSRF validation failed" }, { status: 403 });
  }

  // Admin routes: require admin role
  if (pathname.startsWith(ADMIN_PREFIX)) {
    if (pathname === ADMIN_LOGIN) {
      if (session) {
        if (session.role === "admin") return NextResponse.redirect(new URL("/admin", req.url));
        return NextResponse.redirect(new URL("/", req.url));
      }
      return NextResponse.next();
    }
    if (!session) return NextResponse.redirect(new URL(ADMIN_LOGIN, req.url));
    if (session.role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    const response = NextResponse.next();
    Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    return response;
  }

  // Auth pages: redirect authenticated users away
  if (AUTH_PAGES.includes(pathname)) {
    if (session) {
      if (session.role === "admin") return NextResponse.redirect(new URL("/admin", req.url));
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  }

  // Customer-protected routes: require authenticated + email verified
  if (CUSTOMER_PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    if (!session) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!session.emailVerified && pathname !== "/verify-otp") {
      const v = new URL("/verify-otp", req.url);
      v.searchParams.set("email", "");
      return NextResponse.redirect(v);
    }
    return NextResponse.next();
  }

  // Add security headers to all responses
  const response = NextResponse.next();
  Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

export const runtime = "nodejs";

export const config = {
  matcher: ["/admin/:path*", "/account/:path*", "/checkout/:path*", "/cart", "/wishlist", "/orders/:path*", "/order-success", "/order-tracking", "/login", "/register", "/verify-otp", "/forgot-password", "/reset-password", "/api/:path*"],
};
