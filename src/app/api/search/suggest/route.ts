import { NextResponse } from "next/server";
import { searchSuggestions } from "@/lib/data";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const suggestions = await searchSuggestions(q);
  return NextResponse.json({ suggestions });
}
