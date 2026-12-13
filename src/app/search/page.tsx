import { listProducts } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
export const dynamic = "force-dynamic";
export default async function SearchPage({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const q = sp.q || "";
  const { products } = await listProducts({ q, sort: sp.sort });
  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-1">Search Results</h1>
      <p className="text-slate-600 mb-6">{q ? `Showing results for "${q}"` : "Enter a search term"} • {products.length} found</p>
      {products.length === 0 ? <div className="bg-white rounded-2xl p-10 border text-center">No products found. Try a different search.</div> : <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{products.map((p:any)=> <ProductCard key={p.id} product={p} />)}</div>}
    </main>
  );
}
