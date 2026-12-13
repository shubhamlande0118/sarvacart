import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  users, products, productImages, productVariants, categories,
  orders, orderItems, payments, orderStatusHistory, coupons, couponRedemptions,
  returns, returnItems, refunds, reviews, inventoryLogs, notifications,
  addresses, banners, storeSettings, supportTickets, contactMessages,
  newsletterSubscribers, adminAuditLogs, serviceablePincodes,
} from "@/db/schema";
import { eq, and, desc, or, sql, count, asc } from "drizzle-orm";
import crypto from "crypto";
import { getClientIp, requireAdmin } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { createSession, setSessionCookie } from "@/lib/auth";
import { rateLimit, AUTH_RATE_LIMIT } from "@/lib/rateLimit";
import { z } from "zod";

async function audit(adminId: string | undefined, action: string, entityType: string, entityId: string, details: any, req: Request) {
  try {
    await db.insert(adminAuditLogs).values({
      adminId, action, entityType, entityId: String(entityId), details: details || {},
      ipAddress: await getClientIp(), userAgent: req.headers.get("user-agent") || null,
    });
  } catch {}
}

async function cloudinaryDelete(publicId: string) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto.createHmac("sha256", apiSecret)
    .update(`public_id=${publicId}&timestamp=${timestamp}`)
    .digest("hex");
  try {
    await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `public_id=${encodeURIComponent(publicId)}&api_key=${apiKey}&timestamp=${timestamp}&signature=${signature}`,
    });
  } catch {}
}

/* ============================================================================
   Admin login (POST /api/admin/login)
   ============================================================================ */
async function adminLogin(req: Request) {
  try {
    const ip = await getClientIp();
    const rl = await rateLimit(ip || "unknown", AUTH_RATE_LIMIT.points, AUTH_RATE_LIMIT.duration);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many login attempts. Please try again later." }, { status: 429 });
    }
    const body = await req.json();
    const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    const { email, password } = parsed.data;
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim())).limit(1);
    if (!user || !user.isActive || user.role !== "admin") {
      return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
    const token = await createSession({ userId: user.id, role: user.role, emailVerified: user.emailVerified });
    await audit(user.id, "admin_login", "user", user.id, { email }, req);
    const response = NextResponse.json({ ok: true, role: user.role });
    setSessionCookie(response, token);
    return response;
  } catch {
    return NextResponse.json({ error: "Admin login failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  const first = searchParams.get("action") || "";
  // /api/admin/login
  if (first === "login" || req.url.includes("/api/admin/login")) {
    return adminLogin(req);
  }
  const admin = await requireAdmin().catch(() => null);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await req.json();
    const action = body?.action;

    // ---------- Products ----------
    if (action === "create_product") {
      const p = body.product || {};
      const schema = z.object({
        title: z.string().min(2), slug: z.string().min(2), description: z.string().min(2),
        brand: z.string().min(1), categoryId: z.string().uuid(), subcategoryId: z.string().uuid().optional().nullable(),
        sku: z.string().min(2), originalPrice: z.number().nonnegative(), discountedPrice: z.number().nonnegative(),
        stock: z.number().int().nonnegative(), hsnCode: z.string().optional(),
        isActive: z.boolean().optional(), isFeatured: z.boolean().optional(),
        highlights: z.array(z.string()).optional(), specifications: z.record(z.string(), z.string()).optional(),
      });
      const parsed = schema.safeParse(p);
      if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
      const d = parsed.data;
      const [created] = await db.insert(products).values({
        title: d.title, slug: d.slug, description: d.description, brand: d.brand, categoryId: d.categoryId,
        subcategoryId: d.subcategoryId ?? null, sku: d.sku, hsnCode: d.hsnCode ?? null,
        originalPrice: String(d.originalPrice), discountedPrice: String(d.discountedPrice),
        stock: d.stock, isActive: d.isActive !== false, isFeatured: !!d.isFeatured,
        highlights: d.highlights ?? [], specifications: d.specifications ?? {},
      } as any).returning();
      await db.insert(inventoryLogs).values({ productId: created.id, change: d.stock, reason: "admin_create", referenceId: created.id });
      await audit(admin.id, "create_product", "product", created.id, d, req);
      return NextResponse.json({ ok: true, product: created });
    }
    if (action === "update_product") {
      const p = body.product || {};
      if (!p.id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      const patch: any = { updatedAt: new Date() };
      for (const k of ["title","slug","description","brand","categoryId","subcategoryId","sku","hsnCode","originalPrice","discountedPrice","stock","isActive","isFeatured","highlights","specifications"]) {
        if (p[k] !== undefined) patch[k] = (k === "originalPrice" || k === "discountedPrice") ? String(p[k]) : p[k];
      }
      await db.update(products).set(patch).where(eq(products.id, p.id));
      if (p.stock !== undefined) await db.insert(inventoryLogs).values({ productId: p.id, change: 0, reason: "admin_stock_set", referenceId: p.id });
      await audit(admin.id, "update_product", "product", p.id, patch, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "archive_product") {
      const { productId } = body;
      if (!productId) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      const imgs = await db.select().from(productImages).where(eq(productImages.productId, productId));
      for (const img of imgs) if (img.publicId) await cloudinaryDelete(img.publicId);
      await db.update(products).set({ isActive: false, updatedAt: new Date() } as any).where(eq(products.id, productId));
      await audit(admin.id, "archive_product", "product", productId, {}, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "upload_product_image") {
      const { productId, url, publicId, alt, sortOrder, isPrimary } = body;
      if (!productId || !url) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      if (isPrimary) {
        await db.update(productImages).set({ isPrimary: false }).where(eq(productImages.productId, productId));
      }
      const [img] = await db.insert(productImages).values({ productId, url, publicId: publicId || null, alt: alt || null, isPrimary: isPrimary === true, sortOrder: sortOrder ?? 0 }).returning();
      await audit(admin.id, "upload_product_image", "product_image", img.id, { productId, url, isPrimary }, req);
      return NextResponse.json({ ok: true, image: img });
    }
    if (action === "delete_product_image") {
      const { imageId } = body;
      if (!imageId) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      const [img] = await db.select().from(productImages).where(eq(productImages.id, imageId)).limit(1);
      if (img) {
        if (img.publicId) await cloudinaryDelete(img.publicId);
        await db.delete(productImages).where(eq(productImages.id, imageId));
      }
      await audit(admin.id, "delete_product_image", "product_image", imageId, {}, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "set_primary_product_image") {
      const { productId, imageId } = body;
      if (!productId || !imageId) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      await db.update(productImages).set({ isPrimary: false }).where(eq(productImages.productId, productId));
      await db.update(productImages).set({ isPrimary: true }).where(eq(productImages.id, imageId));
      await audit(admin.id, "set_primary_product_image", "product_image", imageId, { productId }, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "reorder_product_images") {
      const { items } = body;
      for (const it of items) await db.update(productImages).set({ sortOrder: it.sortOrder }).where(eq(productImages.id, it.id));
      return NextResponse.json({ ok: true });
    }
    if (action === "create_variant") {
      const { productId, name, value, extraPrice, stock, sku } = body;
      const [v] = await db.insert(productVariants).values({ productId, name, value, extraPrice: String(extraPrice || 0), stock: Number(stock || 0), sku: sku || null }).returning();
      await audit(admin.id, "create_variant", "product_variant", v.id, { productId, name, value }, req);
      return NextResponse.json({ ok: true, variant: v });
    }
    if (action === "update_variant_stock") {
      const { variantId, change, reason } = body;
      const [v] = await db.select().from(productVariants).where(eq(productVariants.id, variantId)).limit(1);
      if (!v) return NextResponse.json({ error: "Variant not found" }, { status: 404 });
      const newStock = Math.max(0, v.stock + Number(change));
      await db.update(productVariants).set({ stock: newStock, updatedAt: new Date() } as any).where(eq(productVariants.id, variantId));
      await db.insert(inventoryLogs).values({ productId: v.productId, variantId, change: Number(change), reason, referenceId: variantId });
      await audit(admin.id, "update_variant_stock", "product_variant", variantId, { change, newStock, reason }, req);
      return NextResponse.json({ ok: true, stock: newStock });
    }

    // ---------- Categories ----------
    if (action === "create_category") {
      const c = body.category || {};
      if (!c.name || !c.slug) return NextResponse.json({ error: "Missing name/slug" }, { status: 400 });
      const [cat] = await db.insert(categories).values({ name: c.name, slug: c.slug, description: c.description || null, imageUrl: c.imageUrl || null, parentId: c.parentId || null, isActive: c.isActive !== false, sortOrder: Number(c.sortOrder || 0) }).returning();
      await audit(admin.id, "create_category", "category", cat.id, c, req);
      return NextResponse.json({ ok: true, category: cat });
    }
    if (action === "update_category") {
      const c = body.category || {};
      if (!c.id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      await db.update(categories).set({ ...c, updatedAt: new Date() }).where(eq(categories.id, c.id));
      await audit(admin.id, "update_category", "category", c.id, c, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "archive_category") {
      const { categoryId } = body;
      if (!categoryId) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      await db.update(categories).set({ isActive: false, updatedAt: new Date() } as any).where(eq(categories.id, categoryId));
      await audit(admin.id, "archive_category", "category", categoryId, {}, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Coupons ----------
    if (action === "create_coupon") {
      const c = body.coupon || {};
      if (!c.code || !c.discountType || c.discountValue == null) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      const [created] = await db.insert(coupons).values({
        code: String(c.code).toUpperCase(), description: c.description || null,
        discountType: c.discountType, discountValue: String(c.discountValue),
        minOrderAmount: String(c.minOrderAmount || 0), maxDiscount: c.maxDiscount ? String(c.maxDiscount) : null,
        expiresAt: c.expiresAt ? new Date(c.expiresAt) : null,
        usageLimit: c.usageLimit ?? null, isActive: c.isActive !== false, firstOrderOnly: !!c.firstOrderOnly,
      }).returning();
      await audit(admin.id, "create_coupon", "coupon", created.id, c, req);
      return NextResponse.json({ ok: true, coupon: created });
    }
    if (action === "update_coupon") {
      const c = body.coupon || {};
      if (!c.id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      await db.update(coupons).set({ ...c, updatedAt: new Date() }).where(eq(coupons.id, c.id));
      await audit(admin.id, "update_coupon", "coupon", c.id, c, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "toggle_coupon") {
      const { couponId, isActive } = body;
      await db.update(coupons).set({ isActive: !!isActive }).where(eq(coupons.id, couponId));
      await audit(admin.id, "toggle_coupon", "coupon", couponId, { isActive }, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Order status ----------
    if (action === "update_order_status") {
      const { orderId, status, note, carrier, trackingNumber } = body;
      if (!orderId || !status) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
      if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
      const previous = order.status;
      await db.update(orders).set({ status, updatedAt: new Date(), ...(carrier ? { carrier } : {}), ...(trackingNumber ? { trackingNumber } : {}) }).where(eq(orders.id, orderId));
      await db.insert(orderStatusHistory).values({ orderId, previousStatus: previous, newStatus: status, changedBy: admin.id, changedByType: "admin", note: note || null });
      await audit(admin.id, "update_order_status", "order", orderId, { previous, status, note, carrier, trackingNumber }, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Returns ----------
    if (action === "update_return") {
      const { returnId, status, inspectionResult } = body;
      if (!returnId || !status) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      await db.update(returns).set({ status, inspectionResult: inspectionResult || null, updatedAt: new Date() }).where(eq(returns.id, returnId));
      await audit(admin.id, "update_return", "return", returnId, { status, inspectionResult }, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Refunds ----------
    if (action === "update_refund") {
      const { refundId, status, reference } = body;
      if (!refundId || !status) return NextResponse.json({ error: "Missing fields" }, { status: 400 });
      await db.update(refunds).set({ status, reference: reference || null, ...(status === "Processed" ? { processedAt: new Date() } : {}), updatedAt: new Date() }).where(eq(refunds.id, refundId));
      await audit(admin.id, "update_refund", "refund", refundId, { status, reference }, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Customers ----------
    if (action === "toggle_customer") {
      const { userId, isActive } = body;
      if (!userId) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      await db.update(users).set({ isActive: !!isActive, updatedAt: new Date() }).where(eq(users.id, userId));
      await audit(admin.id, "toggle_customer", "user", userId, { isActive }, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Reviews ----------
    if (action === "toggle_review") {
      const { reviewId, isApproved } = body;
      await db.update(reviews).set({ isApproved: !!isApproved }).where(eq(reviews.id, reviewId));
      await audit(admin.id, "toggle_review", "review", reviewId, { isApproved }, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Banners ----------
    if (action === "create_banner") {
      const b = body.banner || {};
      if (!b.title) return NextResponse.json({ error: "Missing title" }, { status: 400 });
      const [created] = await db.insert(banners).values({ title: b.title, subtitle: b.subtitle || null, imageUrl: b.imageUrl || null, ctaText: b.ctaText || null, ctaLink: b.ctaLink || null, placement: b.placement || "home", isActive: b.isActive !== false, sortOrder: Number(b.sortOrder || 0) }).returning();
      await audit(admin.id, "create_banner", "banner", created.id, b, req);
      return NextResponse.json({ ok: true, banner: created });
    }
    if (action === "update_banner") {
      const b = body.banner || {};
      if (!b.id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      await db.update(banners).set({ ...b, updatedAt: new Date() }).where(eq(banners.id, b.id));
      await audit(admin.id, "update_banner", "banner", b.id, b, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "delete_banner") {
      const { bannerId } = body;
      await db.delete(banners).where(eq(banners.id, bannerId));
      await audit(admin.id, "delete_banner", "banner", bannerId, {}, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Store settings ----------
    if (action === "update_settings") {
      const s = body.settings || {};
      const patch: any = { updatedAt: new Date() };
      for (const k of ["storeName","supportEmail","supportPhone","shippingFlatRate","freeShippingThreshold","codEnabled","gstRate","gstNumber","storeAddress"]) {
        if (s[k] !== undefined) patch[k] = s[k];
      }
      await db.update(storeSettings).set(patch).where(eq(storeSettings.id, 1));
      await audit(admin.id, "update_settings", "store_settings", "1", patch, req);
      return NextResponse.json({ ok: true });
    }

    // ---------- Serviceable PIN codes ----------
    if (action === "create_serviceable_pincode") {
      const p = body.pincode || {};
      const schema = z.object({
        pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "PIN code must be a valid 6-digit Indian PIN"),
        city: z.string().trim().min(1, "City is required"),
        state: z.string().trim().min(1, "State is required"),
        isServiceable: z.boolean().optional(),
        codAvailable: z.boolean().optional(),
      });
      const parsed = schema.safeParse(p);
      if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
      const d = parsed.data;
      const [created] = await db.insert(serviceablePincodes).values({
        pincode: d.pincode,
        city: d.city,
        state: d.state,
        isServiceable: d.isServiceable !== false,
        codAvailable: d.codAvailable !== false,
      }).returning();
      await audit(admin.id, "create_serviceable_pincode", "serviceable_pincode", created.id, d, req);
      return NextResponse.json({ ok: true, pincode: created });
    }
    if (action === "update_serviceable_pincode") {
      const p = body.pincode || {};
      if (!p.id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      const patch: any = { updatedAt: new Date() };
      for (const k of ["pincode","city","state","isServiceable","codAvailable"]) {
        if (p[k] !== undefined) patch[k] = k === "pincode" ? String(p[k]) : p[k];
      }
      await db.update(serviceablePincodes).set(patch).where(eq(serviceablePincodes.id, p.id));
      await audit(admin.id, "update_serviceable_pincode", "serviceable_pincode", p.id, patch, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "archive_serviceable_pincode") {
      const { pincodeId } = body;
      if (!pincodeId) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      await db.update(serviceablePincodes).set({ isServiceable: false, updatedAt: new Date() } as any).where(eq(serviceablePincodes.id, pincodeId));
      await audit(admin.id, "archive_serviceable_pincode", "serviceable_pincode", pincodeId, {}, req);
      return NextResponse.json({ ok: true });
    }
    if (action === "toggle_serviceable_pincode") {
      const { pincodeId, isServiceable } = body;
      if (!pincodeId) return NextResponse.json({ error: "Missing id" }, { status: 400 });
      await db.update(serviceablePincodes).set({ isServiceable: !!isServiceable, updatedAt: new Date() } as any).where(eq(serviceablePincodes.id, pincodeId));
      await audit(admin.id, "toggle_serviceable_pincode", "serviceable_pincode", pincodeId, { isServiceable }, req);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Admin request failed" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const admin = await requireAdmin().catch(() => null);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { searchParams } = new URL(req.url);
  const resource = searchParams.get("resource");

  try {
    if (resource === "stats") {
      const [[{ c: customers }], [{ c: productsCount }], [{ c: ordersCount }], [{ s: revenue }], [{ c: pending }], [{ c: delivered }], [{ c: cancelled }], [{ c: pendingPayments }], [{ c: lowStock }], [{ c: returnRequests }], [{ c: refundsCount }]] = await Promise.all([
        db.select({ c: count() }).from(users).where(eq(users.role, "customer")),
        db.select({ c: count() }).from(products),
        db.select({ c: count() }).from(orders),
        db.select({ s: sql`coalesce(sum(${orders.totalAmount}),0)` }).from(orders).where(sql`${orders.status} <> 'Cancelled'`),
        db.select({ c: count() }).from(orders).where(sql`${orders.status} in ('Pending','Confirmed','Processing')`),
        db.select({ c: count() }).from(orders).where(eq(orders.status, "Delivered")),
        db.select({ c: count() }).from(orders).where(eq(orders.status, "Cancelled")),
        db.select({ c: count() }).from(payments).where(eq(payments.status, "Pending")),
        db.select({ c: count() }).from(products).where(sql`${products.stock} <= 5`),
        db.select({ c: count() }).from(returns).where(sql`${returns.status} in ('Requested','Approved')`),
        db.select({ c: count() }).from(refunds),
      ]);
      const recentOrders = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8);
      const recentCustomers = await db.select({ id: users.id, fullName: users.fullName, email: users.email, mobile: users.mobile, createdAt: users.createdAt }).from(users).where(eq(users.role, "customer")).orderBy(desc(users.createdAt)).limit(8);
      return NextResponse.json({ stats: { customers: Number(customers), products: Number(productsCount), orders: Number(ordersCount), revenue: Number(revenue), pending: Number(pending), delivered: Number(delivered), cancelled: Number(cancelled), pendingPayments: Number(pendingPayments), lowStock: Number(lowStock), returnRequests: Number(returnRequests), refunds: Number(refundsCount) }, recentOrders, recentCustomers });
    }
    if (resource === "products") {
      const list = await db.select().from(products).orderBy(desc(products.createdAt)).limit(200);
      return NextResponse.json({ products: list });
    }
    if (resource === "orders") {
      const list = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(200);
      return NextResponse.json({ orders: list });
    }
    if (resource === "customers") {
      const list = await db.select({ id: users.id, fullName: users.fullName, email: users.email, mobile: users.mobile, role: users.role, emailVerified: users.emailVerified, isActive: users.isActive, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt)).limit(200);
      return NextResponse.json({ customers: list });
    }
    if (resource === "coupons") {
      const list = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
      return NextResponse.json({ coupons: list });
    }
    if (resource === "categories") {
      const list = await db.select().from(categories).orderBy(categories.name);
      return NextResponse.json({ categories: list });
    }
    if (resource === "returns") {
      const list = await db.select().from(returns).orderBy(desc(returns.createdAt)).limit(200);
      return NextResponse.json({ returns: list });
    }
    if (resource === "refunds") {
      const list = await db.select().from(refunds).orderBy(desc(refunds.createdAt)).limit(200);
      return NextResponse.json({ refunds: list });
    }
    if (resource === "reviews") {
      const list = await db.select().from(reviews).orderBy(desc(reviews.createdAt)).limit(200);
      return NextResponse.json({ reviews: list });
    }
    if (resource === "banners") {
      const list = await db.select().from(banners).orderBy(asc(banners.sortOrder));
      return NextResponse.json({ banners: list });
    }
    if (resource === "inventory") {
      const list = await db.select().from(products).where(sql`${products.stock} <= 10`).orderBy(asc(products.stock));
      return NextResponse.json({ inventory: list });
    }
    if (resource === "settings") {
      const [s] = await db.select().from(storeSettings).limit(1);
      return NextResponse.json({ settings: s || null });
    }
    if (resource === "support") {
      const list = await db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt)).limit(200);
      return NextResponse.json({ support: list });
    }
    if (resource === "audit") {
      const list = await db.select().from(adminAuditLogs).orderBy(desc(adminAuditLogs.createdAt)).limit(100);
      return NextResponse.json({ audit: list });
    }
    if (resource === "serviceable-pincodes") {
      const list = await db.select().from(serviceablePincodes).orderBy(serviceablePincodes.pincode);
      return NextResponse.json({ pincodes: list });
    }
    return NextResponse.json({ error: "Unknown resource" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed" }, { status: 500 });
  }
}

export async function PATCH(req: Request) { return POST(req); }
export async function DELETE(req: Request) { return POST(req); }
