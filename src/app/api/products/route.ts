import { NextResponse } from "next/server";
import { listProducts } from "@/lib/data";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const filters = {
    q: searchParams.get("q") || undefined,
    category: searchParams.get("category") || undefined,
    subcategory: searchParams.get("subcategory") || undefined,
    brand: searchParams.get("brand") || undefined,
    min: searchParams.get("min") ? Number(searchParams.get("min")) : undefined,
    max: searchParams.get("max") ? Number(searchParams.get("max")) : undefined,
    rating: searchParams.get("rating") ? Number(searchParams.get("rating")) : undefined,
    inStock: searchParams.get("inStock") === "true",
    discount: searchParams.get("discount") === "true",
    sort: searchParams.get("sort") || undefined,
    page: searchParams.get("page") ? Number(searchParams.get("page")) : undefined,
    pageSize: searchParams.get("pageSize") ? Number(searchParams.get("pageSize")) : undefined,
  };
  const result = await listProducts(filters);
  return NextResponse.json(result);
}
