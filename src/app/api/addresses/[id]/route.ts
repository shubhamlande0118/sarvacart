import { NextResponse } from "next/server";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { addressSchema, normalizeAddressInput } from "@/lib/validators";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const normalized = normalizeAddressInput(body);
  const parsed = addressSchema.safeParse(normalized);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  const data = parsed.data;
  const [owned] = await db.select().from(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, user.id))).limit(1);
  if (!owned) return NextResponse.json({ error: "Address not found" }, { status: 404 });
  if (data.isDefault) {
    await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, user.id));
  }
  const [updated] = await db.update(addresses).set({
    fullName: data.fullName, mobile: data.mobile, alternateMobile: data.alternateMobile || null,
    house: data.house, street: data.street, landmark: data.landmark || null, city: data.city,
    district: data.district, state: data.state, country: data.country || "India", pincode: data.pincode,
    addressType: data.addressType, isDefault: data.isDefault ?? owned.isDefault, updatedAt: new Date(),
  }).where(eq(addresses.id, id)).returning();
  return NextResponse.json({ address: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const [owned] = await db.select().from(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, user.id))).limit(1);
  if (!owned) return NextResponse.json({ error: "Address not found" }, { status: 404 });
  await db.delete(addresses).where(eq(addresses.id, id));
  if (owned.isDefault) {
    const [another] = await db.select().from(addresses).where(eq(addresses.userId, user.id)).limit(1);
    if (another) await db.update(addresses).set({ isDefault: true }).where(eq(addresses.id, another.id));
  }
  return NextResponse.json({ ok: true });
}
