import { listProducts } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
export const dynamic = "force-dynamic";
export default async function Page() {
  const { products } = await listProducts({ category: "mens-fashion" });
  return <main className="container-page py-8"><h1 className="text-3xl font-bold mb-2">Men&apos;s Fashion</h1><p className="text-slate-600 mb-6">T-shirts, shirts, jeans, ethnic wear and essentials.</p><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{products.map((p:any)=><ProductCard key={p.id} product={p}/>)}</div></main>;
}
