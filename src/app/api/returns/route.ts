import { NextResponse } from "next/server";
import { db } from "@/db";
import { returns, returnItems, orders, orderItems, products, notifications, inventoryLogs } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { z } from "zod";

const createReturnSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().min(1, "Reason is required"),
  items: z.array(z.object({ orderItemId: z.string().uuid(), productId: z.string().uuid(), quantity: z.number().int().positive() })).min(1),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(returns).where(eq(returns.userId, user.id)).orderBy(desc(returns.createdAt)).limit(50);
  return NextResponse.json({ returns: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const parsed = createReturnSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    const { orderId, reason, items } = parsed.data;

    const [order] = await db.select().from(orders).where(and(eq(orders.id, orderId), eq(orders.userId, user.id))).limit(1);
    if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (order.status !== "Delivered") return NextResponse.json({ error: "Only delivered orders can be returned" }, { status: 400 });

    const result = await db.transaction(async (tx) => {
      const [r] = await tx.insert(returns).values({ orderId, userId: user.id, reason, status: "Requested" }).returning();
      for (const it of items) {
        await tx.insert(returnItems).values({ returnId: r.id, orderItemId: it.orderItemId, productId: it.productId, quantity: it.quantity });
      }
      await tx.insert(notifications).values({ userId: user.id, title: "Return requested", message: `Return requested for order ${order.orderNumber}.` });
      return r;
    });
    return NextResponse.json({ ok: true, return: result }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create return request" }, { status: 500 });
  }
}
