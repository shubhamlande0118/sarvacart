import { NextResponse } from "next/server";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { addressSchema, normalizeAddressInput } from "@/lib/validators";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(addresses).where(eq(addresses.userId, user.id)).orderBy(addresses.createdAt);
  return NextResponse.json({ addresses: rows });
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body = await req.json();
    const normalized = normalizeAddressInput(body);
    const parsed = addressSchema.safeParse(normalized);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
    const data = parsed.data;
    const existing = await db.select().from(addresses).where(eq(addresses.userId, user.id));
    const makeDefault = data.isDefault || existing.length === 0;
    if (makeDefault) {
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, user.id));
    }
    const [created] = await db.insert(addresses).values({
      userId: user.id,
      fullName: data.fullName,
      mobile: data.mobile,
      alternateMobile: data.alternateMobile || null,
      house: data.house,
      street: data.street,
      landmark: data.landmark || null,
      city: data.city,
      district: data.district,
      state: data.state,
      country: data.country || "India",
      pincode: data.pincode,
      addressType: data.addressType,
      isDefault: makeDefault,
    }).returning();
    return NextResponse.json({ address: created }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed to save address" }, { status: 500 });
  }
}
