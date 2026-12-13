import { NextResponse } from "next/server";
import { db } from "@/db";
import { refunds } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(refunds).where(eq(refunds.userId, user.id)).orderBy(desc(refunds.createdAt)).limit(50);
  return NextResponse.json({ refunds: rows });
}
