import { Resend } from "resend";

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  return { apiKey, from };
}

export function emailConfigStatus() {
  const { apiKey, from } = getResendConfig();
  return {
    resendConfigured: !!apiKey,
    fromConfigured: !!from,
  };
}

export async function sendEmailOtp(to: string, otp: string, purpose: "verify" | "reset" = "verify") {
  const { apiKey, from } = getResendConfig();
  if (!apiKey) {
    return { ok: false as const, error: "Email service is not configured. Set RESEND_API_KEY in environment variables." };
  }
  if (!from) {
    return { ok: false as const, error: "Email service is not configured. Set EMAIL_FROM in environment variables." };
  }
  const resend = new Resend(apiKey);
  const subject = purpose === "verify" ? "Verify your SarvaCart email" : "Reset your SarvaCart password";
  const text = purpose === "verify"
    ? `Your SarvaCart verification OTP is ${otp}. It expires in 5 minutes.`
    : `Your SarvaCart password reset OTP is ${otp}. It expires in 10 minutes.`;
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#151C2C"><h2>SarvaCart</h2><p>${text}</p><p style="font-size:24px;font-weight:700;letter-spacing:4px">${otp}</p><p>If you did not request this, you can ignore this email.</p></div>`;
  try {
    const res = await resend.emails.send({ from, to, subject, html, text });
    if (res.error) {
      // Distinguish Resend API errors from configuration errors
      const msg = res.error.message || "Failed to send email";
      if (msg.includes("API key") || msg.includes("authentication")) {
        return { ok: false as const, error: "Email service is misconfigured. Verify RESEND_API_KEY is valid." };
      }
      if (msg.includes("domain") || msg.includes("sender") || msg.includes("from")) {
        return { ok: false as const, error: "Email sender is not verified. Verify EMAIL_FROM domain in Resend." };
      }
      return { ok: false as const, error: `Email delivery failed: ${msg}` };
    }
    return { ok: true as const };
  } catch (e: any) {
    const msg = e?.message || "Failed to send email";
    if (msg.includes("API key") || msg.includes("authentication")) {
      return { ok: false as const, error: "Email service is misconfigured. Verify RESEND_API_KEY is valid." };
    }
    if (msg.includes("domain") || msg.includes("sender") || msg.includes("from")) {
      return { ok: false as const, error: "Email sender is not verified. Verify EMAIL_FROM domain in Resend." };
    }
    return { ok: false as const, error: `Email delivery failed: ${msg}` };
  }
}
