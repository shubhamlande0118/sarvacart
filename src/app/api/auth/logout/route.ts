import { NextResponse } from "next/server";
import { getSession, clearSession, revokeSession } from "@/lib/auth";

export async function POST() {
  try {
    const session = await getSession();
    if (session) {
      await revokeSession(session.sessionId);
    }
  } catch {}
  await clearSession();
  return NextResponse.json({ ok: true });
}
