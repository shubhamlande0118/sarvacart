import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { verifyPassword } from "@/lib/password";
import { adminAuditLogs } from "@/db/schema";
import { z } from "zod";
import { getClientIp } from "@/lib/auth";
import { rateLimit, AUTH_RATE_LIMIT } from "@/lib/rateLimit";
import { createSession, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", AUTH_RATE_LIMIT.points, AUTH_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many login attempts. Please try again later." }, { status: 429 });
    }
    const body = await req.json();
    const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    const { email, password } = parsed.data;
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim())).limit(1);
    if (!user || !user.isActive || user.role !== "admin") {
      return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
    const token = await createSession({ userId: user.id, role: user.role, emailVerified: user.emailVerified });
    const response = NextResponse.json({ ok: true, role: user.role });
    setSessionCookie(response, token);
    try {
      const ip = await getClientIp();
      await db.insert(adminAuditLogs).values({
        adminId: user.id, action: "admin_login", entityType: "user", entityId: user.id,
        details: { email }, ipAddress: ip, userAgent: req.headers.get("user-agent") || null,
      });
    } catch {}
    return response;
  } catch (e) {
    return NextResponse.json({ error: "Admin login failed" }, { status: 500 });
  }
}
