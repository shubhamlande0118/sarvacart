import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, emailVerificationOtps } from "@/db/schema";
import { and, eq, desc, isNull } from "drizzle-orm";
import { z } from "zod";
import { verifyOtpHash, OTP_MAX_ATTEMPTS } from "@/lib/otp";
import { getClientIp, createSession, setSessionCookie } from "@/lib/auth";
import { rateLimit, AUTH_RATE_LIMIT } from "@/lib/rateLimit";

const verifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  purpose: z.enum(["verify", "reset"]).default("verify"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verifyOtpSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    const { email, otp, purpose } = parsed.data;

    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", AUTH_RATE_LIMIT.points, AUTH_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many verification attempts. Please try again later." }, { status: 429 });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Already verified -> just create a session (for verify purpose)
    if (purpose === "verify" && user.emailVerified) {
      const token = await createSession({ userId: user.id, role: user.role, emailVerified: true });
      const response = NextResponse.json({ ok: true, alreadyVerified: true });
      setSessionCookie(response, token);
      return response;
    }

    const [record] = await db.select().from(emailVerificationOtps)
      .where(and(
        eq(emailVerificationOtps.userId, user.id),
        eq(emailVerificationOtps.purpose, purpose),
        isNull(emailVerificationOtps.consumedAt)
      ))
      .orderBy(desc(emailVerificationOtps.createdAt)).limit(1);

    if (!record) return NextResponse.json({ error: "No OTP found. Please resend." }, { status: 400 });
    if (new Date(record.expiresAt) < new Date()) return NextResponse.json({ error: "OTP expired. Please resend." }, { status: 400 });
    if (record.attempts >= record.maxAttempts) return NextResponse.json({ error: "Maximum verification attempts exceeded. Please resend OTP." }, { status: 429 });

    const valid = verifyOtpHash(otp, record.otpHash);
    if (!valid) {
      await db.update(emailVerificationOtps).set({ attempts: record.attempts + 1 }).where(eq(emailVerificationOtps.id, record.id));
      return NextResponse.json({ error: "Incorrect OTP" }, { status: 400 });
    }

    await db.update(emailVerificationOtps).set({ consumedAt: new Date() }).where(eq(emailVerificationOtps.id, record.id));

    const updates: any = { updatedAt: new Date() };
    if (purpose === "verify") updates.emailVerified = true;
    await db.update(users).set(updates).where(eq(users.id, user.id));

    const token = await createSession({ userId: user.id, role: user.role, emailVerified: purpose === "verify" || user.emailVerified });
    const response = NextResponse.json({ ok: true });
    setSessionCookie(response, token);
    return response;
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
