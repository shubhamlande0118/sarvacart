import { describe, it } from "node:test";
import assert from "node:assert";
import { generateOtp, hashOtp, verifyOtpHash, generateResetToken } from "./otp.ts";

process.env.OTP_HMAC_SECRET ??= "test-only-otp-hmac-secret-for-unit-tests";

describe("OTP security", () => {
  it("generates a 6-digit numeric OTP", () => {
    const otp = generateOtp();
    assert.strictEqual(otp.length, 6);
    assert.ok(/^\d{6}$/.test(otp), "OTP must be 6 digits");
  });

  it("does not produce identical consecutive OTPs", () => {
    const a = generateOtp();
    const b = generateOtp();
    assert.notStrictEqual(a, b, "consecutive OTPs must differ");
  });

  it("hashes and verifies OTP correctly", () => {
    const otp = "123456";
    const hash = hashOtp(otp);
    assert.ok(verifyOtpHash(otp, hash));
    assert.ok(!verifyOtpHash("000000", hash));
  });

  it("uses timing-safe comparison (wrong OTP fails)", () => {
    const h1 = hashOtp("111111");
    const h2 = hashOtp("222222");
    assert.ok(verifyOtpHash("111111", h1));
    assert.ok(!verifyOtpHash("111111", h2));
  });

  it("generateResetToken produces a secure 64-char hex token", () => {
    const t1 = generateResetToken();
    const t2 = generateResetToken();
    assert.strictEqual(t1.length, 64);
    assert.notStrictEqual(t1, t2);
    assert.ok(/^[0-9a-f]{64}$/.test(t1));
  });
});
