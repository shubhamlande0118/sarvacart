import { NextResponse } from "next/server";
import { db } from "@/db";
import { carts, cartItems, products, productImages, coupons, storeSettings } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { requireVerifiedUser, getCurrentUser } from "@/lib/auth";

async function getOrCreateCart(userId: string) {
  let [cart] = await db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  if (!cart) [cart] = await db.insert(carts).values({ userId }).returning();
  return cart;
}

async function buildCart(userId: string) {
  const cart = await getOrCreateCart(userId);
  const items = await db.select({ item: cartItems, product: products }).from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id)).where(eq(cartItems.cartId, cart.id));
  const ids = items.map(i => i.product.id);
  const imgs = ids.length ? await db.select().from(productImages) : [];
  const detailed = items.map(({ item, product }) => ({
    id: item.id, productId: product.id, quantity: item.quantity, variantSelection: item.variantSelection,
    title: product.title, slug: product.slug, brand: product.brand, sku: product.sku,
    originalPrice: Number(product.originalPrice), discountedPrice: Number(product.discountedPrice),
    stock: product.stock, image: imgs.find(im => im.productId === product.id)?.url || null, isActive: product.isActive,
  }));
  const subtotal = detailed.reduce((s, i) => s + i.discountedPrice * i.quantity, 0);
  let discountAmount = 0;
  let coupon: any = null;
  if (cart.couponCode) {
    const [c] = await db.select().from(coupons).where(eq(coupons.code, cart.couponCode)).limit(1);
    if (c && c.isActive && (!c.expiresAt || new Date(c.expiresAt) > new Date()) && subtotal >= Number(c.minOrderAmount || 0)) {
      coupon = c;
      if (c.discountType === 'percentage') {
        discountAmount = subtotal * (Number(c.discountValue) / 100);
        if (c.maxDiscount) discountAmount = Math.min(discountAmount, Number(c.maxDiscount));
      } else {
        discountAmount = Number(c.discountValue);
      }
      discountAmount = Math.min(discountAmount, subtotal);
    } else {
      await db.update(carts).set({ couponCode: null }).where(eq(carts.id, cart.id));
    }
  }
  const [settings] = await db.select().from(storeSettings).limit(1);
  const flatRate = settings ? Number(settings.shippingFlatRate || 49) : 49;
  const freeThreshold = settings ? Number(settings.freeShippingThreshold || 999) : 999;
  const taxable = Math.max(0, subtotal - discountAmount);
  const shippingFee = taxable >= freeThreshold || subtotal === 0 ? 0 : flatRate;
  const total = Math.max(0, taxable + shippingFee);
  return { cartId: cart.id, couponCode: coupon?.code || null, items: detailed, summary: { subtotal, discountAmount, shippingFee, total, taxAmount: 0 } };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await buildCart(user.id));
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { productId, quantity = 1, variantSelection = {} } = body || {};
  if (!productId || quantity < 1) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product || !product.isActive) return NextResponse.json({ error: "Product unavailable" }, { status: 400 });
  if (quantity > product.stock) return NextResponse.json({ error: "Insufficient stock" }, { status: 400 });
  const cart = await getOrCreateCart(user.id);
  const [existing] = await db.select().from(cartItems).where(and(eq(cartItems.cartId, cart.id), eq(cartItems.productId, productId))).limit(1);
  if (existing) {
    const newQty = existing.quantity + Number(quantity);
    if (newQty > product.stock) return NextResponse.json({ error: "Insufficient stock" }, { status: 400 });
    await db.update(cartItems).set({ quantity: newQty, variantSelection }).where(eq(cartItems.id, existing.id));
  } else {
    await db.insert(cartItems).values({ cartId: cart.id, productId, quantity: Number(quantity), variantSelection });
  }
  await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
  return NextResponse.json(await buildCart(user.id));
}

export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { itemId, quantity, couponCode } = body || {};
  const cart = await getOrCreateCart(user.id);
  if (couponCode !== undefined) {
    if (couponCode === null || couponCode === "") {
      await db.update(carts).set({ couponCode: null }).where(eq(carts.id, cart.id));
    } else {
      const [c] = await db.select().from(coupons).where(eq(coupons.code, String(couponCode).toUpperCase())).limit(1);
      if (!c || !c.isActive) return NextResponse.json({ error: "Invalid coupon" }, { status: 400 });
      if (c.expiresAt && new Date(c.expiresAt) < new Date()) return NextResponse.json({ error: "Coupon expired" }, { status: 400 });
      await db.update(carts).set({ couponCode: c.code }).where(eq(carts.id, cart.id));
    }
  }
  if (itemId && quantity != null) {
    const [item] = await db.select({ item: cartItems, product: products }).from(cartItems).innerJoin(products, eq(cartItems.productId, products.id)).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id))).limit(1);
    if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    if (Number(quantity) <= 0) {
      await db.delete(cartItems).where(eq(cartItems.id, itemId));
    } else {
      if (Number(quantity) > item.product.stock) return NextResponse.json({ error: "Insufficient stock" }, { status: 400 });
      await db.update(cartItems).set({ quantity: Number(quantity) }).where(eq(cartItems.id, itemId));
    }
  }
  return NextResponse.json(await buildCart(user.id));
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const itemId = searchParams.get("itemId");
  const cart = await getOrCreateCart(user.id);
  if (itemId) {
    await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)));
  }
  return NextResponse.json(await buildCart(user.id));
}
