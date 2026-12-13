import "server-only";
import { db } from "@/db";
import { products, categories, productImages, productVariants, reviews } from "@/db/schema";
import { and, eq, ilike, gte, lte, desc, asc, or, sql, inArray } from "drizzle-orm";

export async function getCategories() {
  return db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.sortOrder), asc(categories.name));
}

export async function getCategoryBySlug(slug: string) {
  const [cat] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return cat || null;
}

export async function getProductBySlug(slug: string) {
  const [p] = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
  if (!p) return null;
  const imgs = await db.select().from(productImages).where(eq(productImages.productId, p.id)).orderBy(asc(productImages.sortOrder));
  const vars = await db.select().from(productVariants).where(eq(productVariants.productId, p.id));
  const revs = await db.select().from(reviews).where(eq(reviews.productId, p.id)).orderBy(desc(reviews.createdAt)).limit(20);
  const cat = (await db.select().from(categories).where(eq(categories.id, p.categoryId)).limit(1))[0] || null;
  const sub = p.subcategoryId ? (await db.select().from(categories).where(eq(categories.id, p.subcategoryId)).limit(1))[0] || null : null;
  return { ...p, images: imgs, variants: vars, reviews: revs, category: cat, subcategory: sub };
}

export async function getRelatedProducts(categoryId: string, excludeId: string) {
  const rows = await db.select().from(products).where(and(eq(products.categoryId, categoryId), eq(products.isActive, true), sql`${products.id} <> ${excludeId}`)).limit(8);
  return await attachImages(rows);
}

export async function attachImages(rows: any[]) {
  if (rows.length === 0) return [];
  const ids = rows.map(r => r.id);
  const imgs = await db.select().from(productImages).where(inArray(productImages.productId, ids));
  return rows.map(r => ({ ...r, images: imgs.filter(i => i.productId === r.id) }));
}

export type ProductFilters = {
  q?: string; category?: string; subcategory?: string; brand?: string; min?: number; max?: number; rating?: number; inStock?: boolean; discount?: boolean; sort?: string; page?: number; pageSize?: number;
};

export async function listProducts(filters: ProductFilters = {}) {
  const page = Math.max(1, filters.page || 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize || 20));
  const offset = (page - 1) * pageSize;
  const conds: any[] = [eq(products.isActive, true)];
  if (filters.category) {
    const cat = await getCategoryBySlug(filters.category);
    if (cat) {
      // if parent, include subcategory products via category or subcategory
      conds.push(or(eq(products.categoryId, cat.id), eq(products.subcategoryId, cat.id))!);
    }
  }
  if (filters.q) {
    const q = `%${filters.q}%`;
    conds.push(or(ilike(products.title, q), ilike(products.brand, q), ilike(products.description, q))!);
  }
  if (filters.brand) conds.push(ilike(products.brand, `%${filters.brand}%`));
  if (filters.min != null) conds.push(gte(products.discountedPrice, String(filters.min)));
  if (filters.max != null) conds.push(lte(products.discountedPrice, String(filters.max)));
  if (filters.rating != null) conds.push(gte(products.rating, String(filters.rating)));
  if (filters.inStock) conds.push(sql`${products.stock} > 0`);
  if (filters.discount) conds.push(sql`${products.originalPrice} > ${products.discountedPrice}`);

  let order: any = desc(products.createdAt);
  switch (filters.sort) {
    case 'price_asc': order = asc(products.discountedPrice); break;
    case 'price_desc': order = desc(products.discountedPrice); break;
    case 'rating': order = desc(products.rating); break;
    case 'newest': order = desc(products.createdAt); break;
    case 'popularity': order = desc(products.ratingCount); break;
  }
  const rows = await db.select().from(products).where(and(...conds)).orderBy(order).limit(pageSize).offset(offset);
  const [{ count }] = await db.select({ count: sql`count(*)` }).from(products).where(and(...conds));
  return { products: await attachImages(rows), total: Number(count), page, pageSize };
}

export async function searchSuggestions(q: string) {
  if (!q || q.trim().length < 2) return [];
  const like = `%${q}%`;
  const rows = await db.select({ id: products.id, title: products.title, slug: products.slug, brand: products.brand }).from(products)
    .where(and(eq(products.isActive, true), or(ilike(products.title, like), ilike(products.brand, like))!)).limit(8);
  return rows;
}
