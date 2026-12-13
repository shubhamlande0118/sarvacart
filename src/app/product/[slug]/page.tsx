import { getProductBySlug, getRelatedProducts } from "@/lib/data";
import { notFound } from "next/navigation";
import Image from "next/image";
import { formatINR, calcDiscountPercent } from "@/lib/utils";
import ProductCard from "@/components/ProductCard";

export const dynamic = "force-dynamic";
import AddToCartButton from "@/components/AddToCartButton";

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const discount = calcDiscountPercent(Number(product.originalPrice), Number(product.discountedPrice));
  const related = await getRelatedProducts(product.categoryId, product.id);
  const mainImg = product.images?.find((im: any) => im.isPrimary)?.url || product.images?.[0]?.url;
  const specs = (product.specifications || {}) as Record<string,string>;

  return (
    <main className="container-page py-8">
      <div className="grid md:grid-cols-2 gap-8 bg-white rounded-3xl border border-slate-200 p-4 md:p-6">
        <div>
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100">
            {mainImg && <Image src={mainImg} alt={product.title} fill className="object-cover" priority sizes="(max-width:768px) 100vw, 50vw" />}
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-2 mt-3">{product.images.map((im:any)=> <div key={im.id} className="relative w-20 h-20 rounded-lg overflow-hidden border"><Image src={im.url} alt="" fill className="object-cover"/></div>)}</div>
          )}
        </div>
        <div>
          <p className="text-sm text-slate-500">{product.brand} {product.category ? `• ${product.category.name}` : ''}</p>
          <h1 className="text-2xl md:text-3xl font-bold mt-1">{product.title}</h1>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-2xl font-bold">{formatINR(product.discountedPrice)}</span>
            {discount>0 && <><span className="text-slate-400 line-through">{formatINR(product.originalPrice)}</span><span className="text-green-600 font-semibold">{discount}% off</span></>}
          </div>
          <div className="mt-1 text-sm text-slate-600">★ {Number(product.rating).toFixed(1)} • {product.ratingCount} ratings • SKU: {product.sku}</div>
          <div className="mt-3">{product.stock > 0 ? <span className="text-green-700 font-medium">In Stock ({product.stock} available)</span> : <span className="text-red-600 font-medium">Out of Stock</span>}</div>
          <p className="mt-4 text-slate-700 leading-relaxed">{product.description}</p>

          {product.variants?.length > 0 && (
            <div className="mt-4 space-y-2">
              <h3 className="font-semibold">Variants</h3>
              <div className="flex flex-wrap gap-2 text-sm">{product.variants.map((v:any)=> <span key={v.id} className="px-3 py-1 border rounded-full">{v.name}: {v.value}</span>)}</div>
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <AddToCartButton productId={product.id} disabled={product.stock<=0} />
          </div>

          {Object.keys(specs).length > 0 && (
            <div className="mt-6">
              <h3 className="font-semibold mb-2">Specifications</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {Object.entries(specs).map(([k,v])=> (
                  <div key={k} className="bg-slate-50 rounded-lg px-3 py-2 flex justify-between gap-4"><span className="text-slate-500">{k}</span><span className="font-medium text-right">{String(v)}</span></div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {related.length>0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold mb-4">Related Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{related.map((p:any)=> <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </main>
  );
}
