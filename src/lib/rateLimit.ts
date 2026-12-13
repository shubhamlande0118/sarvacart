// Simple in-memory rate limiter (no external dependencies)
type RateLimitEntry = {
  count: number;
  resetTime: number;
};

const rateLimitMap = new Map<string, RateLimitEntry>();

export async function rateLimit(
  identifier: string,
  points: number = 5,
  durationSeconds: number = 60
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const entry = rateLimitMap.get(identifier);

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + durationSeconds * 1000 });
    return { allowed: true, remaining: points - 1 };
  }

  if (entry.count >= points) {
    return { allowed: false, remaining: 0 };
  }

  entry.count++;
  rateLimitMap.set(identifier, entry);
  return { allowed: true, remaining: points - entry.count };
}

export const AUTH_RATE_LIMIT = { points: 5, duration: 60 }; // 5 attempts per minute
export const OTP_RATE_LIMIT = { points: 3, duration: 60 }; // 3 OTP attempts per minute
export const REGISTRATION_RATE_LIMIT = { points: 3, duration: 300 }; // 3 registrations per 5 minutes
