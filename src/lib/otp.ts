import crypto from "crypto";

const OTP_LENGTH = 6;
const OTP_ALPHABET = "0123456789";

function getHmacSecret(): crypto.KeyObject {
  const secret = process.env.OTP_HMAC_SECRET;
  if (!secret || secret.includes("replace-with")) {
    throw new Error("OTP_HMAC_SECRET is required and must not be a placeholder");
  }
  return crypto.createSecretKey(Buffer.from(secret, "utf8"));
}

/**
 * Generate a cryptographically secure 6-digit numeric OTP.
 * Never uses Math.random.
 */
export function generateOtp(): string {
  const bytes = crypto.randomBytes(OTP_LENGTH);
  let otp = "";
  for (let i = 0; i < OTP_LENGTH; i++) {
    otp += OTP_ALPHABET[bytes[i] % OTP_ALPHABET.length];
  }
  // Ensure leading-zero-safe numeric string of exactly OTP_LENGTH digits
  return otp.padStart(OTP_LENGTH, "0");
}

/**
 * HMAC-sign an OTP so it cannot be forged even if the DB is read.
 * Stores a keyed hash rather than a plain SHA-256 of the OTP.
 */
export function hashOtp(otp: string): string {
  return crypto.createHmac("sha256", getHmacSecret()).update(otp).digest("hex");
}

export function verifyOtpHash(otp: string, hash: string): boolean {
  const expected = hashOtp(otp);
  return crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(hash, "utf8"));
}

/**
 * Generate a cryptographically secure reset token (for future password-reset-by-token flows).
 */
export function generateResetToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHmac("sha256", getHmacSecret()).update(token).digest("hex");
}

export function verifyTokenHash(token: string, hash: string): boolean {
  const expected = hashToken(token);
  return crypto.timingSafeEqual(Buffer.from(expected, "utf8"), Buffer.from(hash, "utf8"));
}

/** OTP expiry: 5 minutes */
export const OTP_EXPIRY_MS = 5 * 60 * 1000;
/** Resend cooldown: 60 seconds */
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
/** Reset OTP expiry: 10 minutes */
export const RESET_OTP_EXPIRY_MS = 10 * 60 * 1000;
/** Max incorrect attempts */
export const OTP_MAX_ATTEMPTS = 5;
