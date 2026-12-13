import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, emailVerificationOtps } from "@/db/schema";
import { eq } from "drizzle-orm";
import { registerSchema } from "@/lib/validators";
import { hashPassword } from "@/lib/password";
import { generateOtp, hashOtp, OTP_EXPIRY_MS, OTP_RESEND_COOLDOWN_MS, OTP_MAX_ATTEMPTS } from "@/lib/otp";
import { sendEmailOtp } from "@/lib/email";
import { getClientIp } from "@/lib/auth";
import { rateLimit, REGISTRATION_RATE_LIMIT } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", REGISTRATION_RATE_LIMIT.points, REGISTRATION_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many registration attempts. Please try again later." }, { status: 429 });
    }
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const { fullName, email, mobile, password } = parsed.data;

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: "Email is already registered" }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const now = new Date();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);
    const resendAvailableAt = new Date(Date.now() + OTP_RESEND_COOLDOWN_MS);

    // An email must actually be sent before reporting successful delivery.
    // Send first; only create the account if delivery succeeds.
    const sent = await sendEmailOtp(email, otp, "verify");
    if (!sent.ok) {
      return NextResponse.json(
        { error: sent.error || "Failed to send verification email" },
        { status: 503 }
      );
    }

    const result = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ fullName, email, mobile, passwordHash, role: "customer", emailVerified: false })
        .returning();
      await tx.insert(emailVerificationOtps).values({
        userId: user.id,
        purpose: "verify",
        otpHash,
        expiresAt,
        resendAvailableAt,
        attempts: 0,
        maxAttempts: OTP_MAX_ATTEMPTS,
      });
      return user;
    });

    return NextResponse.json(
      { ok: true, requiresVerification: true, email: result.email },
      { status: 201 }
    );
  } catch (e: any) {
    console.error("Registration error:", e?.message || e);
    return NextResponse.json({ error: e?.message || "Registration failed" }, { status: 500 });
  }
}
