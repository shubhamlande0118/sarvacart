import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, emailVerificationOtps } from "@/db/schema";
import { and, eq, desc, isNull } from "drizzle-orm";
import { z } from "zod";
import { verifyOtpHash } from "@/lib/otp";
import { hashPassword } from "@/lib/password";
import { getClientIp } from "@/lib/auth";
import { rateLimit, OTP_RATE_LIMIT } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const schema = z.object({
      email: z.string().trim().toLowerCase().email(),
      otp: z.string().regex(/^\d{6}$/),
      password: z.string().min(8),
      confirmPassword: z.string(),
    }).refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    const { email, otp, password } = parsed.data;

    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", OTP_RATE_LIMIT.points, OTP_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many password reset attempts. Please try again later." }, { status: 429 });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

    const [record] = await db.select().from(emailVerificationOtps)
      .where(and(eq(emailVerificationOtps.userId, user.id), eq(emailVerificationOtps.purpose, "reset"), isNull(emailVerificationOtps.consumedAt)))
      .orderBy(desc(emailVerificationOtps.createdAt)).limit(1);

    if (!record) return NextResponse.json({ error: "No OTP found. Please request again." }, { status: 400 });
    if (new Date(record.expiresAt) < new Date()) return NextResponse.json({ error: "OTP expired" }, { status: 400 });
    if (record.attempts >= record.maxAttempts) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });

    const valid = verifyOtpHash(otp, record.otpHash);
    if (!valid) {
      await db.update(emailVerificationOtps).set({ attempts: record.attempts + 1 }).where(eq(emailVerificationOtps.id, record.id));
      return NextResponse.json({ error: "Incorrect OTP" }, { status: 400 });
    }

    // Consume this OTP and invalidate any other unconsumed reset OTPs
    await db.update(emailVerificationOtps).set({ consumedAt: new Date() }).where(eq(emailVerificationOtps.id, record.id));

    const passwordHash = await hashPassword(password);
    await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, user.id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
