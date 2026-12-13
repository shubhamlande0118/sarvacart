import { listProducts } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { products } = await listProducts({ category: "perfumes-fragrances" });
  return <main className="container-page py-8"><h1 className="text-3xl font-bold mb-2">Perfumes & Fragrances</h1><p className="text-slate-600 mb-6">Signature scents for men, women, and luxury collections.</p><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{products.map((p:any)=><ProductCard key={p.id} product={p}/>)}</div></main>;
}
