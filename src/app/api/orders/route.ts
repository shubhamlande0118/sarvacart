import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  orders, orderItems, payments, addresses, carts, cartItems, products,
  productImages, coupons, couponRedemptions, inventoryLogs, notifications,
  orderStatusHistory, storeSettings, serviceablePincodes,
} from "@/db/schema";
import { and, eq, sql, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { randomUUID, randomInt } from "crypto";

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const seq = randomInt(100000, 1000000);
  return `SC-${year}-${seq}`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cond = user.role === "admin" ? undefined : eq(orders.userId, user.id);
  const rows = await db.select().from(orders).where(cond).orderBy(desc(orders.createdAt));
  return NextResponse.json({ orders: rows });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!user.emailVerified) return NextResponse.json({ error: "Email not verified." }, { status: 403 });
  if (!user.isActive) return NextResponse.json({ error: "Account is suspended." }, { status: 403 });

  try {
    const body = await req.json();
    const { addressId, paymentMethod, idempotencyKey } = body || {};
    if (!addressId) return NextResponse.json({ error: "Delivery address is required" }, { status: 400 });
    if (!paymentMethod || !["COD", "ONLINE"].includes(paymentMethod)) return NextResponse.json({ error: "Invalid payment method" }, { status: 400 });

    if (paymentMethod === "ONLINE" && !(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)) {
      return NextResponse.json({ error: "Online payments are not configured. Use Cash on Delivery." }, { status: 400 });
    }

    const idem = idempotencyKey || randomUUID();

    if (idempotencyKey) {
      const [existing] = await db.select().from(orders).where(and(eq(orders.userId, user.id), eq(orders.idempotencyKey, idem))).limit(1);
      if (existing) return NextResponse.json({ ok: true, order: existing, duplicate: true });
    }

    const result = await db.transaction(async (tx) => {
      const [addr] = await tx.select().from(addresses).where(and(eq(addresses.id, addressId), eq(addresses.userId, user.id))).limit(1);
      if (!addr) throw new Error("INVALID_ADDRESS");
      for (const f of ["fullName", "mobile", "house", "street", "city", "district", "state", "pincode", "country"] as const) {
        if (!String((addr as any)[f] || "").trim()) throw new Error("INVALID_ADDRESS");
      }
      if (!/^[6-9]\d{9}$/.test(addr.mobile)) throw new Error("INVALID_ADDRESS");
      if (!/^[1-9][0-9]{5}$/.test(addr.pincode)) throw new Error("INVALID_ADDRESS");
      const [svc] = await tx.select().from(storeSettings).limit(1);
      const [pincodeSvc] = await tx.select().from(serviceablePincodes).where(eq(serviceablePincodes.pincode, addr.pincode)).limit(1);
      if (!pincodeSvc || !pincodeSvc.isServiceable) throw new Error("PIN_NOT_SERVICEABLE");

      const [cart] = await tx.select().from(carts).where(eq(carts.userId, user.id)).limit(1);
      if (!cart) throw new Error("EMPTY_CART");
      const items = await tx.select({ item: cartItems, product: products }).from(cartItems).innerJoin(products, eq(cartItems.productId, products.id)).where(eq(cartItems.cartId, cart.id));
      if (items.length === 0) throw new Error("EMPTY_CART");

      let subtotal = 0;
      const lineItems: any[] = [];
      for (const { item, product } of items) {
        if (!product.isActive) throw new Error("PRODUCT_UNAVAILABLE");
        if (item.quantity <= 0) throw new Error("INVALID_QUANTITY");
        // Row lock the product within the transaction
        const [locked] = await tx.select().from(products).where(eq(products.id, product.id)).limit(1);
        if (!locked || !locked.isActive) throw new Error("PRODUCT_UNAVAILABLE");
        if (locked.stock < item.quantity) throw new Error(`INSUFFICIENT_STOCK:${locked.title}`);
        const unit = Number(locked.discountedPrice);
        const lineTotal = unit * item.quantity;
        subtotal += lineTotal;
        const [img] = await tx.select().from(productImages).where(eq(productImages.productId, locked.id)).limit(1);
        lineItems.push({ productId: locked.id, title: locked.title, sku: locked.sku, image: img?.url || null, unit, quantity: item.quantity, variantSelection: item.variantSelection || {}, lineTotal });
      }

      let discountAmount = 0;
      let couponCode: string | null = null;
      let couponRow: any = null;
      if (cart.couponCode) {
        const [c] = await tx.select().from(coupons).where(eq(coupons.code, cart.couponCode)).limit(1);
        if (c && c.isActive && (!c.expiresAt || new Date(c.expiresAt) > new Date())) {
          if (c.usageLimit && c.usedCount >= c.usageLimit) throw new Error("COUPON_LIMIT");
          if (c.firstOrderOnly) {
            const [prev] = await tx.select().from(orders).where(eq(orders.userId, user.id)).limit(1);
            if (prev) throw new Error("COUPON_FIRST_ORDER");
          }
          const [redemption] = await tx.select().from(couponRedemptions).where(and(eq(couponRedemptions.couponId, c.id), eq(couponRedemptions.userId, user.id))).limit(1);
          if (redemption) throw new Error("COUPON_REDEEMED");
          if (subtotal < Number(c.minOrderAmount || 0)) throw new Error("COUPON_MIN");
          couponRow = c; couponCode = c.code;
          if (c.discountType === "percentage") {
            discountAmount = subtotal * (Number(c.discountValue) / 100);
            if (c.maxDiscount) discountAmount = Math.min(discountAmount, Number(c.maxDiscount));
          } else discountAmount = Number(c.discountValue);
          discountAmount = Math.min(discountAmount, subtotal);
        } else {
          await tx.update(carts).set({ couponCode: null }).where(eq(carts.id, cart.id));
        }
      }

      const taxable = Math.max(0, subtotal - discountAmount);
      const shippingFee = taxable >= Number(svc.freeShippingThreshold || 999) || subtotal === 0 ? 0 : Number(svc.shippingFlatRate || 49);
      const gstRate = 18;
      const taxAmount = Math.round((taxable * gstRate) / 100 * 100) / 100;
      const totalAmount = Math.max(0, taxable + shippingFee + taxAmount);

      const method = paymentMethod;
      const paymentStatus = "Pending";

      let orderNumber: string = "";
      let order: any;
      for (let attempt = 0; attempt < 5; attempt++) {
        orderNumber = generateOrderNumber();
        try {
          [order] = await tx.insert(orders).values({
            orderNumber, userId: user.id, status: "Confirmed", paymentMethod: method, paymentStatus,
            addressSnapshot: {
              fullName: addr.fullName, mobile: addr.mobile, alternateMobile: addr.alternateMobile, house: addr.house,
              street: addr.street, landmark: addr.landmark, city: addr.city, district: addr.district, state: addr.state,
              country: addr.country, pincode: addr.pincode, addressType: addr.addressType,
            },
            subtotal: String(subtotal.toFixed(2)), discountAmount: String(discountAmount.toFixed(2)),
            shippingFee: String(shippingFee.toFixed(2)), taxAmount: String(taxAmount.toFixed(2)), totalAmount: String(totalAmount.toFixed(2)),
            couponCode, idempotencyKey: idem,
          }).returning();
          break;
        } catch (e: any) {
          if (e?.code === "23505") continue;
          throw e;
        }
      }
      if (!order) throw new Error("ORDER_NUMBER_COLLISION");

      await tx.insert(orderStatusHistory).values({ orderId: order.id, previousStatus: null, newStatus: "Confirmed", changedBy: user.id, changedByType: "customer", note: "Order placed" });

      for (const li of lineItems) {
        await tx.insert(orderItems).values({
          orderId: order.id, productId: li.productId, titleSnapshot: li.title, skuSnapshot: li.sku,
          imageSnapshot: li.image, unitPrice: String(li.unit.toFixed(2)), quantity: li.quantity,
          variantSelection: li.variantSelection, lineTotal: String(li.lineTotal.toFixed(2)),
        });
        await tx.update(products).set({ stock: sql`${products.stock} - ${li.quantity}`, updatedAt: new Date() }).where(eq(products.id, li.productId));
        await tx.insert(inventoryLogs).values({ productId: li.productId, change: -li.quantity, reason: "order", referenceId: order.id });
      }

      if (couponRow) {
        await tx.update(coupons).set({ usedCount: sql`${coupons.usedCount} + 1` }).where(eq(coupons.id, couponRow.id));
        await tx.insert(couponRedemptions).values({ couponId: couponRow.id, userId: user.id, orderId: order.id });
      }

      await tx.insert(payments).values({ orderId: order.id, provider: method, status: paymentStatus, amount: String(totalAmount.toFixed(2)) });
      await tx.insert(notifications).values({ userId: user.id, title: "Order confirmed", message: `Your order ${orderNumber} has been placed successfully.` });
      await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
      await tx.update(carts).set({ couponCode: null, updatedAt: new Date() }).where(eq(carts.id, cart.id));
      return order;
    });

    return NextResponse.json({ ok: true, order: result }, { status: 201 });
  } catch (e: any) {
    const msg = e?.message || "ORDER_FAILED";
    const map: Record<string, [string, number]> = {
      INVALID_ADDRESS: ["Please provide a complete, valid delivery address.", 400],
      PIN_NOT_SERVICEABLE: ["Your PIN code is not serviceable for delivery.", 400],
      EMPTY_CART: ["Your cart is empty.", 400],
      PRODUCT_UNAVAILABLE: ["One or more products are unavailable.", 400],
      INVALID_QUANTITY: ["Invalid product quantity.", 400],
      COUPON_LIMIT: ["Coupon usage limit reached.", 400],
      COUPON_FIRST_ORDER: ["Coupon is for first-time customers only.", 400],
      COUPON_REDEEMED: ["Coupon already redeemed by your account.", 400],
      COUPON_MIN: ["Coupon minimum order amount not met.", 400],
    };
    if (msg.startsWith("INSUFFICIENT_STOCK")) return NextResponse.json({ error: `Insufficient stock for ${msg.replace("INSUFFICIENT_STOCK:", "")}` }, { status: 400 });
    if (map[msg]) return NextResponse.json({ error: map[msg][0] }, { status: map[msg][1] });
    console.error(e);
    return NextResponse.json({ error: "Failed to create order. Please try again." }, { status: 500 });
  }
}
