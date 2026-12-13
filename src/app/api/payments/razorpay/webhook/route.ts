import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, payments, orderStatusHistory, notifications } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });

  const signature = req.headers.get("x-razorpay-signature") || "";
  const body = await req.text();

  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: any;
  try { payload = JSON.parse(body); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const event = payload.event;
  const paymentEntity = payload.payload?.payment?.entity || {};
  const razorpayOrderId = paymentEntity.order_id;
  const razorpayPaymentId = paymentEntity.id;
  const status = paymentEntity.status; // captured, failed, etc.

  if (!razorpayOrderId) return NextResponse.json({ received: true });

  // Idempotency: skip if already processed for this payment
  const [existing] = await db.select().from(payments).where(eq(payments.providerPaymentId, razorpayPaymentId)).limit(1);
  if (existing && existing.status !== "Pending") return NextResponse.json({ received: true });

  const [payment] = await db.select().from(payments).where(eq(payments.providerOrderId, razorpayOrderId)).limit(1);
  if (!payment) return NextResponse.json({ received: true });

  const [order] = await db.select().from(orders).where(eq(orders.id, payment.orderId)).limit(1);
  if (!order) return NextResponse.json({ received: true });

  const isSuccess = event === "payment.captured" || status === "captured";
  const isFailure = event === "payment.failed" || status === "failed";

  await db.update(payments).set({
    providerPaymentId: razorpayPaymentId,
    providerSignature: signature,
    status: isSuccess ? "Paid" : isFailure ? "Failed" : payment.status,
    updatedAt: new Date(),
  }).where(eq(payments.id, payment.id));

  if (isSuccess) {
    await db.update(orders).set({ paymentStatus: "Paid", status: "Confirmed", updatedAt: new Date() }).where(eq(orders.id, order.id));
    await db.insert(orderStatusHistory).values({ orderId: order.id, previousStatus: order.status, newStatus: "Confirmed", changedBy: null, changedByType: "system", note: "Razorpay payment captured" });
    await db.insert(notifications).values({ userId: order.userId, title: "Payment received", message: `Payment for order ${order.orderNumber} was received.` });
  } else if (isFailure) {
    await db.update(orders).set({ paymentStatus: "Failed", updatedAt: new Date() }).where(eq(orders.id, order.id));
    await db.insert(notifications).values({ userId: order.userId, title: "Payment failed", message: `Payment for order ${order.orderNumber} failed.` });
  }

  return NextResponse.json({ received: true });
}
