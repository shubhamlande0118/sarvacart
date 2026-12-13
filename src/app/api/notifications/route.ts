import { NextResponse } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db.select().from(notifications).where(eq(notifications.userId, user.id)).orderBy(desc(notifications.createdAt)).limit(50);
  const [unread] = await db.select({ c: db.$count(notifications) }).from(notifications).where(and(eq(notifications.userId, user.id), eq(notifications.isRead, false)));
  return NextResponse.json({ notifications: rows, unreadCount: Number(unread.c) });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const { id, isRead } = body || {};
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await db.update(notifications).set({ isRead: !!isRead }).where(eq(notifications.id, id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await db.delete(notifications).where(eq(notifications.id, id));
  return NextResponse.json({ ok: true });
}
