import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, sessions } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

const COOKIE_NAME = "sarvacart_session";

export function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.includes("replace-with") || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a real secret of at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = {
  userId: string;
  role: string;
  emailVerified: boolean;
  sessionId: string;
};

const SESSION_TTL_MS = 60 * 60 * 24 * 7; // 7 days

export async function createSession(payload: Omit<SessionPayload, "sessionId">): Promise<string> {
  const sessionId = crypto.randomUUID();
  const token = await new SignJWT({ ...payload, sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());

  const hash = crypto.createHash("sha256").update(token).digest("hex");

  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({
    id: sessionId,
    userId: payload.userId,
    tokenHash: hash,
    expiresAt,
    lastUsedAt: new Date(),
  });

  return token;
}

export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", { httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: 0 });
}

export async function revokeSession(sessionId: string) {
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.id, sessionId));
}

export async function revokeAllUserSessions(userId: string) {
  await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.userId, userId));
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  let payload: any;
  try {
    const { payload: verified } = await jwtVerify(token, getSecret());
    payload = verified;
  } catch {
    return null;
  }

  const userId = String((payload as any).userId || payload.sub || "");
  const sessionId = String((payload as any).sessionId || "");
  if (!userId || !sessionId) return null;

  const [record] = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.userId, userId), eq(sessions.id, sessionId)))
    .limit(1);
  if (!record) return null;
  if (record.revokedAt) return null;
  if (record.expiresAt && new Date(record.expiresAt) < new Date()) return null;

  await db.update(sessions).set({ lastUsedAt: new Date() }).where(eq(sessions.id, sessionId));

  return {
    userId,
    role: String((payload as any).role || "customer"),
    emailVerified: Boolean((payload as any).emailVerified),
    sessionId,
  };
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session?.userId) return null;
  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user || !user.isActive) return null;
  return { ...user, sessionId: session.sessionId, role: session.role, emailVerified: session.emailVerified };
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireVerifiedUser() {
  const user = await requireUser();
  if (!user.emailVerified) throw new Error("EMAIL_NOT_VERIFIED");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") throw new Error("FORBIDDEN");
  return user;
}

export async function getClientIp(): Promise<string | null> {
  try {
    const h = await headers();
    const fwd = h.get("x-forwarded-for");
    if (fwd) return fwd.split(",")[0].trim();
    const real = h.get("x-real-ip");
    if (real) return real;
    return null;
  } catch {
    return null;
  }
}
