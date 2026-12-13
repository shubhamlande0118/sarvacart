"use client";
import Link from "next/link";
import Image from "next/image";
import { formatINR, calcDiscountPercent } from "@/lib/utils";
import { ShoppingCart, Heart } from "lucide-react";

export default function ProductCard({ product }: { product: any }) {
  const primaryImg = product.images?.find((im: any) => im.isPrimary)?.url || product.images?.[0]?.url;
  const img = primaryImg || "https://images.pexels.com/photos/9652434/pexels-photo-9652434.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
  const discount = calcDiscountPercent(Number(product.originalPrice), Number(product.discountedPrice));
  async function addToCart(e: any) {
    e.preventDefault();
    const res = await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product.id, quantity: 1 }) });
    if (res.status === 401) { window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname); return; }
    if (res.ok) window.dispatchEvent(new Event('sarva:cart'));
    else alert((await res.json()).error || 'Could not add to cart');
  }
  async function toggleWish(e: any) {
    e.preventDefault();
    const res = await fetch('/api/wishlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: product.id }) });
    if (res.status === 401) { window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname); return; }
  }
  return (
    <Link href={`/product/${product.slug}`} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition flex flex-col">
      <div className="relative aspect-[4/3] bg-slate-100">
        <Image src={img} alt={product.title} fill className="object-cover group-hover:scale-105 transition duration-500" sizes="(max-width:768px) 50vw, 25vw" />
        {discount > 0 && <span className="absolute top-2 left-2 bg-[#16A34A] text-white text-xs font-semibold px-2 py-1 rounded-full">{discount}% off</span>}
        <button onClick={toggleWish} className="absolute top-2 right-2 bg-white/90 p-1.5 rounded-full hover:text-red-500"><Heart className="w-4 h-4"/></button>
      </div>
      <div className="p-3 flex flex-col flex-1">
        <p className="text-xs text-slate-500">{product.brand}</p>
        <h3 className="font-semibold text-sm line-clamp-2 min-h-[2.5rem]">{product.title}</h3>
        <div className="mt-1 flex items-center gap-2">
          <span className="font-bold text-[#151C2C]">{formatINR(product.discountedPrice)}</span>
          {discount > 0 && <span className="text-xs text-slate-400 line-through">{formatINR(product.originalPrice)}</span>}
        </div>
        <div className="text-xs text-slate-500 mt-1">★ {Number(product.rating).toFixed(1)} ({product.ratingCount || 0})</div>
        <div className="mt-auto pt-3 flex gap-2">
          <button onClick={addToCart} className="flex-1 inline-flex items-center justify-center gap-1 bg-[#0755B8] text-white text-xs font-medium py-2 rounded-lg hover:brightness-110"><ShoppingCart className="w-4 h-4"/>Add</button>
        </div>
      </div>
    </Link>
  );
}
