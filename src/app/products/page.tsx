import { listProducts, getCategories } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
import Link from "next/link";
import { Skeleton } from "@/components/Skeleton";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const filters = {
    q: sp.q, category: sp.category, subcategory: sp.subcategory, brand: sp.brand,
    min: sp.min ? Number(sp.min) : undefined, max: sp.max ? Number(sp.max) : undefined,
    rating: sp.rating ? Number(sp.rating) : undefined, inStock: sp.inStock === 'true', discount: sp.discount === 'true', sort: sp.sort,
    page: sp.page ? Number(sp.page) : 1, pageSize: sp.pageSize ? Number(sp.pageSize) : 20,
  };
  const result = await listProducts(filters);
  const products = result.products || [];
  const total = result.total || 0;
  const page = result.page || 1;
  const pageSize = result.pageSize || 20;
  const categories = (await getCategories()).filter((c: any) => !c.parentId);
  const brands = Array.from(new Set(products.map((p: any) => p.brand))).sort();

  function buildHref(next: Record<string, string | undefined>) {
    const merged: any = { ...sp, ...next };
    Object.keys(merged).forEach((k) => { if (!merged[k]) delete merged[k]; });
    const qs = new URLSearchParams(merged).toString();
    return `/products${qs ? `?${qs}` : ''}`;
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <main className="container-page py-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold">All Products</h1>
          <p className="text-slate-600">{total} products found</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-600">Sort:</span>
          {[[ '', 'Newest'], ['price_asc', 'Price: Low to High'], ['price_desc', 'Price: High to Low'], ['rating', 'Customer Rating'], ['popularity', 'Popularity']].map(([v, l]) => (
            <Link key={v} href={buildHref({ sort: v || undefined })} className={`px-3 py-1.5 rounded-full border ${(sp.sort || '') === v ? 'bg-[#0755B8] text-white border-[#0755B8]' : 'bg-white border-slate-200 hover:border-slate-400'}`}>{l}</Link>
          ))}
        </div>
      </div>
      <div className="grid md:grid-cols-[260px_1fr] gap-6">
        <aside className="bg-white rounded-2xl border border-slate-200 p-4 h-fit space-y-5 text-sm">
          <div><h3 className="font-semibold mb-2">Category</h3><div className="space-y-1">{categories.map((c: any) => <Link key={c.id} href={buildHref({ category: sp.category === c.slug ? undefined : c.slug })} className={`block px-2 py-1 rounded ${sp.category === c.slug ? 'bg-blue-50 text-[#0755B8] font-medium' : 'hover:bg-slate-50'}`}>{c.name}</Link>)}</div></div>
          <div><h3 className="font-semibold mb-2">Price</h3><div className="flex flex-wrap gap-2">{[['', 'Any'], ['0', 'Under ₹1000', '1000'], ['1000', '₹1000-₹5000', '5000'], ['5000', '₹5000+', '']].map((r: any) => {
            const active = (sp.min || '') === (r[0] || '') && (sp.max || '') === (r[2] || '');
            return <Link key={r[1]} href={buildHref({ min: r[0] || undefined, max: r[2] || undefined })} className={`px-2 py-1 rounded border ${active ? 'bg-[#0755B8] text-white border-[#0755B8]' : 'border-slate-200'}`}>{r[1]}</Link>;
          })}</div></div>
          <div><h3 className="font-semibold mb-2">Brand</h3><div className="space-y-1 max-h-40 overflow-auto">{brands.map(b => <Link key={b} href={buildHref({ brand: sp.brand === b ? undefined : b })} className={`block px-2 py-1 rounded ${sp.brand === b ? 'bg-blue-50 text-[#0755B8] font-medium' : 'hover:bg-slate-50'}`}>{b}</Link>)}</div></div>
          <div><h3 className="font-semibold mb-2">Availability</h3><Link href={buildHref({ inStock: sp.inStock === 'true' ? undefined : 'true' })} className={`px-2 py-1 rounded border inline-block ${sp.inStock === 'true' ? 'bg-[#0755B8] text-white border-[#0755B8]' : 'border-slate-200'}`}>In Stock</Link></div>
          <div><h3 className="font-semibold mb-2">Discount</h3><Link href={buildHref({ discount: sp.discount === 'true' ? undefined : 'true' })} className={`px-2 py-1 rounded border inline-block ${sp.discount === 'true' ? 'bg-[#0755B8] text-white border-[#0755B8]' : 'border-slate-200'}`}>On Sale</Link></div>
          <Link href="/products" className="block text-center text-[#0755B8] font-medium">Clear filters</Link>
        </aside>
        <div>
          {products.length === 0 ? <div className="bg-white rounded-2xl p-10 text-center border">No products match your filters.</div> : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{products.map((p: any) => <ProductCard key={p.id} product={p} />)}</div>
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <Link href={buildHref({ page: String(page > 1 ? page - 1 : 1) })} className="px-3 py-1.5 rounded border border-slate-300 text-sm hover:bg-slate-50">Prev</Link>
                  <span className="px-3 py-1.5 rounded border border-slate-300 text-sm">Page {page} of {totalPages}</span>
                  <Link href={buildHref({ page: String(page < totalPages ? page + 1 : totalPages) })} className="px-3 py-1.5 rounded border border-slate-300 text-sm hover:bg-slate-50">Next</Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
