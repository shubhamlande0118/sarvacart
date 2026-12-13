import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, payments } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import crypto from "crypto";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)) {
    return NextResponse.json({ error: "Razorpay is not configured." }, { status: 503 });
  }

  try {
    const { orderId, amount } = await req.json();
    if (!orderId || !amount) return NextResponse.json({ error: "Missing orderId or amount" }, { status: 400 });

    const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order || order.userId !== user.id) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.paymentMethod !== "ONLINE") return NextResponse.json({ error: "Order is not an online payment order" }, { status: 400 });

    const amountInPaise = Math.round(Number(amount) * 100);
    const receipt = `rcpt_${order.orderNumber}`;

    const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
    const razorpayRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: amountInPaise, currency: "INR", receipt, notes: { orderId: order.id, orderNumber: order.orderNumber } }),
    });
    const rz = await razorpayRes.json();
    if (!razorpayRes.ok) {
      return NextResponse.json({ error: rz.error?.description || "Razorpay order creation failed" }, { status: 502 });
    }

    await db.update(payments).set({ providerOrderId: rz.id, status: "Pending", updatedAt: new Date() }).where(eq(payments.orderId, order.id));

    return NextResponse.json({ ok: true, razorpayOrderId: rz.id, amount: rz.amount, currency: rz.currency, key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Razorpay order creation failed" }, { status: 500 });
  }
}
