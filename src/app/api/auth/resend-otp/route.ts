import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, emailVerificationOtps } from "@/db/schema";
import { and, eq, desc, isNull } from "drizzle-orm";
import { generateOtp, hashOtp, OTP_EXPIRY_MS, OTP_RESEND_COOLDOWN_MS, OTP_MAX_ATTEMPTS } from "@/lib/otp";
import { sendEmailOtp } from "@/lib/email";
import { z } from "zod";
import { getClientIp } from "@/lib/auth";
import { rateLimit, OTP_RATE_LIMIT } from "@/lib/rateLimit";

const resendOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  purpose: z.enum(["verify", "reset"]).default("verify"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = resendOtpSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    const { email, purpose } = parsed.data;

    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", OTP_RATE_LIMIT.points, OTP_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many OTP requests. Please try again later." }, { status: 429 });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
    if (purpose === "verify" && user.emailVerified) return NextResponse.json({ ok: true, message: "Email already verified" });

    const [last] = await db.select().from(emailVerificationOtps)
      .where(and(eq(emailVerificationOtps.userId, user.id), eq(emailVerificationOtps.purpose, purpose), isNull(emailVerificationOtps.consumedAt)))
      .orderBy(desc(emailVerificationOtps.createdAt)).limit(1);

    if (last && new Date(last.resendAvailableAt) > new Date()) {
      const wait = Math.ceil((new Date(last.resendAvailableAt).getTime() - Date.now()) / 1000);
      return NextResponse.json({ error: `Please wait ${wait}s before resending OTP` }, { status: 429 });
    }

    // Invalidate older unconsumed OTPs for this purpose on successful resend
    if (last) {
      await db.update(emailVerificationOtps).set({ consumedAt: new Date() }).where(eq(emailVerificationOtps.id, last.id));
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    const resendAvailableAt = new Date(Date.now() + OTP_RESEND_COOLDOWN_MS);
    await db.insert(emailVerificationOtps).values({
      userId: user.id,
      purpose,
      otpHash,
      expiresAt,
      resendAvailableAt,
      attempts: 0,
      maxAttempts: OTP_MAX_ATTEMPTS,
    });

    const sent = await sendEmailOtp(email, otp, purpose);
    if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to resend OTP" }, { status: 500 });
  }
}
