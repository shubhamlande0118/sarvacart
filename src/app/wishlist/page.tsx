"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";

export default function WishlistPage() {
  const [items,setItems]=useState<any[]>([]); const [loading,setLoading]=useState(true);
  async function load(){ setLoading(true); const res=await fetch('/api/wishlist'); if(res.status===401){ window.location.href='/login?next=/wishlist'; return; } const d=await res.json(); setItems(d.items||[]); setLoading(false); }
  useEffect(()=>{ load(); },[]);
  async function remove(productId:string){ await fetch('/api/wishlist',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId})}); load(); }
  async function moveToCart(productId:string){ const res=await fetch('/api/cart',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({productId,quantity:1})}); if(res.ok){ await remove(productId); window.dispatchEvent(new Event('sarva:cart')); } else { alert((await res.json()).error||'Failed'); } }
  if(loading) return <main className="container-page py-10">Loading wishlist...</main>;
  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">My Wishlist</h1>
      {items.length===0 ? <div className="bg-white rounded-2xl border p-10 text-center">Your wishlist is empty. <Link href="/products" className="text-[#0755B8] font-medium">Browse products</Link></div> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map(i=> (
            <div key={i.id} className="bg-white rounded-2xl border p-4 flex gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.image} alt={i.title} className="w-24 h-24 object-cover rounded-xl bg-slate-100"/>
              <div className="flex-1">
                <Link href={`/product/${i.slug}`} className="font-semibold hover:text-[#0755B8] line-clamp-2">{i.title}</Link>
                <p className="text-sm text-slate-500">{i.brand}</p>
                <p className="font-bold mt-1">{formatINR(i.discountedPrice)}</p>
                <div className="mt-2 flex gap-2 text-sm"><button onClick={()=>moveToCart(i.productId)} className="bg-[#0755B8] text-white px-3 py-1.5 rounded-lg">Move to Cart</button><button onClick={()=>remove(i.productId)} className="border px-3 py-1.5 rounded-lg">Remove</button></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
