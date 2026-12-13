import { NextResponse } from "next/server";
import { emailConfigStatus } from "@/lib/email";

export async function GET() {
  return NextResponse.json({
    razorpay: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    cod: true,
    email: emailConfigStatus(),
  });
}
