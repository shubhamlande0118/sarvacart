import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { loginSchema } from "@/lib/validators";
import { verifyPassword } from "@/lib/password";
import { getClientIp, createSession, setSessionCookie } from "@/lib/auth";
import { rateLimit, AUTH_RATE_LIMIT } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", AUTH_RATE_LIMIT.points, AUTH_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many login attempts. Please try again later." }, { status: 429 });
    }
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    const { email, password } = parsed.data;
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !user.isActive) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    const token = await createSession({ userId: user.id, role: user.role, emailVerified: user.emailVerified });
    const response = NextResponse.json({ ok: true, emailVerified: user.emailVerified, role: user.role });
    setSessionCookie(response, token);
    return response;
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
