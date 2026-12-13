import { NextResponse } from "next/server";
import { db } from "@/db";
import { wishlists, products, productImages } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select({ w: wishlists, p: products }).from(wishlists).innerJoin(products, eq(wishlists.productId, products.id)).where(eq(wishlists.userId, user.id));
  const ids = rows.map(r => r.p.id);
  const imgs = ids.length ? await db.select().from(productImages).where(inArray(productImages.productId, ids)) : [];
  const items = rows.map(r => ({ id: r.w.id, productId: r.p.id, title: r.p.title, slug: r.p.slug, brand: r.p.brand, originalPrice: Number(r.p.originalPrice), discountedPrice: Number(r.p.discountedPrice), stock: r.p.stock, image: imgs.find(i => i.productId === r.p.id)?.url || null }));
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { productId } = await req.json();
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });
  const [existing] = await db.select().from(wishlists).where(and(eq(wishlists.userId, user.id), eq(wishlists.productId, productId))).limit(1);
  if (existing) {
    await db.delete(wishlists).where(eq(wishlists.id, existing.id));
    return NextResponse.json({ ok: true, wished: false });
  }
  await db.insert(wishlists).values({ userId: user.id, productId });
  return NextResponse.json({ ok: true, wished: true });
}
