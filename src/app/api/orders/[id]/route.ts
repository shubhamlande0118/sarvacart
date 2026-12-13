import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, orderItems, payments, orderStatusHistory, inventoryLogs, returns, products, notifications } from "@/db/schema";
import { and, eq, sql, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

const CANCELLABLE = ["Pending", "Confirmed", "Processing"];

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const cond = user.role === "admin" ? eq(orders.id, id) : and(eq(orders.id, id), eq(orders.userId, user.id));
  const [order] = await db.select().from(orders).where(cond).limit(1);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
  const pays = await db.select().from(payments).where(eq(payments.orderId, order.id));
  const history = await db.select().from(orderStatusHistory).where(eq(orderStatusHistory.orderId, id)).orderBy(desc(orderStatusHistory.createdAt));
  return NextResponse.json({ order, items, payments: pays, history });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const action = body?.action;
  const [order] = await db.select().from(orders).where(and(eq(orders.id, id), eq(orders.userId, user.id))).limit(1);
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (action === "cancel") {
    if (!CANCELLABLE.includes(order.status)) return NextResponse.json({ error: "Order cannot be cancelled at this stage" }, { status: 400 });
    const result = await db.transaction(async (tx) => {
      await tx.update(orders).set({ status: "Cancelled", updatedAt: new Date() }).where(eq(orders.id, id));
      await tx.insert(orderStatusHistory).values({ orderId: id, previousStatus: order.status, newStatus: "Cancelled", changedBy: user.id, changedByType: "customer", note: "Customer cancelled" });
      // Restore stock exactly once (idempotent via status check already done)
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
      for (const it of items) {
        await tx.update(products).set({ stock: sql`${products.stock} + ${it.quantity}`, updatedAt: new Date() }).where(eq(products.id, it.productId));
        await tx.insert(inventoryLogs).values({ productId: it.productId, change: it.quantity, reason: "cancel_restore", referenceId: id });
      }
      await tx.insert(payments).values({ orderId: id, provider: order.paymentMethod, status: "Refunded", amount: order.totalAmount });
      await tx.insert(notifications).values({ userId: user.id, title: "Order cancelled", message: `Order ${order.orderNumber} has been cancelled and stock restored.` });
      return { ok: true };
    });
    return NextResponse.json(result);
  }

  if (action === "return") {
    if (order.status !== "Delivered") return NextResponse.json({ error: "Only delivered orders can be returned" }, { status: 400 });
    await db.update(orders).set({ status: "Return Requested", updatedAt: new Date() }).where(eq(orders.id, id));
    await db.insert(orderStatusHistory).values({ orderId: id, previousStatus: order.status, newStatus: "Return Requested", changedBy: user.id, changedByType: "customer", note: "Customer requested return" });
    await db.insert(notifications).values({ userId: user.id, title: "Return requested", message: `Return requested for order ${order.orderNumber}.` });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
