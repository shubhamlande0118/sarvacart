import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, emailVerificationOtps } from "@/db/schema";
import { and, eq, desc, isNull } from "drizzle-orm";
import { z } from "zod";
import { generateOtp, hashOtp, RESET_OTP_EXPIRY_MS, OTP_RESEND_COOLDOWN_MS, OTP_MAX_ATTEMPTS } from "@/lib/otp";
import { sendEmailOtp } from "@/lib/email";
import { getClientIp } from "@/lib/auth";
import { rateLimit, OTP_RATE_LIMIT } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Valid email required" }, { status: 400 });
    const { email } = parsed.data;

    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", OTP_RATE_LIMIT.points, OTP_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many password reset requests. Please try again later." }, { status: 429 });
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (!user) {
      // Do not leak whether the email exists
      return NextResponse.json({ ok: true, message: "If the account exists, a reset OTP has been sent." });
    }

    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + RESET_OTP_EXPIRY_MS);
    const resendAvailableAt = new Date(Date.now() + OTP_RESEND_COOLDOWN_MS);
    await db.insert(emailVerificationOtps).values({
      userId: user.id,
      purpose: "reset",
      otpHash,
      expiresAt,
      resendAvailableAt,
      attempts: 0,
      maxAttempts: OTP_MAX_ATTEMPTS,
    });

    const sent = await sendEmailOtp(email, otp, "reset");
    if (!sent.ok) return NextResponse.json({ error: sent.error }, { status: 500 });
    return NextResponse.json({ ok: true, message: "Password reset OTP sent to your email." });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}
