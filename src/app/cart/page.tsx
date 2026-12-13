"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";
import { Trash2 } from "lucide-react";

export default function CartPage() {
  const [cart,setCart]=useState<any>(null); const [loading,setLoading]=useState(true); const [code,setCode]=useState(""); const [msg,setMsg]=useState<string|null>(null);
  async function load(){ setLoading(true); const res=await fetch('/api/cart'); if(res.status===401){ window.location.href='/login?next=/cart'; return; } setCart(await res.json()); setLoading(false); }
  useEffect(()=>{ load(); },[]);
  async function updateQty(itemId:string, quantity:number){ await fetch('/api/cart',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({itemId,quantity})}); window.dispatchEvent(new Event('sarva:cart')); load(); }
  async function remove(itemId:string){ await fetch(`/api/cart?itemId=${itemId}`,{method:'DELETE'}); window.dispatchEvent(new Event('sarva:cart')); load(); }
  async function apply(){ setMsg(null); const res=await fetch('/api/cart',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({couponCode:code})}); const d=await res.json(); if(!res.ok){setMsg(d.error||'Invalid coupon');} else {setMsg('Coupon applied'); setCart(d);} }
  if(loading) return <main className="container-page py-10">Loading cart...</main>;
  const items = cart?.items||[];
  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">Shopping Cart</h1>
      {items.length===0 ? (
        <div className="bg-white rounded-2xl border p-10 text-center"><p className="text-slate-600 mb-4">Your cart is empty.</p><Link href="/products" className="bg-[#0755B8] text-white px-5 py-2.5 rounded-xl font-semibold">Continue Shopping</Link></div>
      ) : (
        <div className="grid lg:grid-cols-[1fr_360px] gap-6">
          <div className="space-y-4">
            {items.map((i:any)=> (
              <div key={i.id} className="bg-white rounded-2xl border p-4 flex gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.image} alt={i.title} className="w-24 h-24 object-cover rounded-xl bg-slate-100" />
                <div className="flex-1">
                  <Link href={`/product/${i.slug}`} className="font-semibold hover:text-[#0755B8]">{i.title}</Link>
                  <p className="text-sm text-slate-500">{i.brand}</p>
                  <p className="mt-1 font-bold">{formatINR(i.discountedPrice)} {i.originalPrice>i.discountedPrice && <span className="text-sm text-slate-400 line-through ml-2">{formatINR(i.originalPrice)}</span>}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex items-center border rounded-lg"><button onClick={()=>updateQty(i.id, i.quantity-1)} className="px-3 py-1">-</button><span className="px-3">{i.quantity}</span><button onClick={()=>updateQty(i.id, i.quantity+1)} className="px-3 py-1">+</button></div>
                    <button onClick={()=>remove(i.id)} className="text-red-600 text-sm inline-flex items-center gap-1"><Trash2 className="w-4 h-4"/>Remove</button>
                    {i.stock < i.quantity && <span className="text-xs text-red-600">Only {i.stock} left</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="bg-white rounded-2xl border p-5 h-fit">
            <h2 className="font-semibold text-lg mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(cart.summary.subtotal)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span className="text-green-700">- {formatINR(cart.summary.discountAmount)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{cart.summary.shippingFee===0?'FREE':formatINR(cart.summary.shippingFee)}</span></div>
              <hr/>
              <div className="flex justify-between font-bold text-base"><span>Total</span><span>{formatINR(cart.summary.total)}</span></div>
            </div>
            <div className="mt-4">
              <label className="text-sm font-medium">Apply Coupon</label>
              <div className="flex gap-2 mt-1"><input value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="WELCOME10" className="flex-1 border rounded-lg px-3 py-2 text-sm"/><button onClick={apply} className="bg-slate-900 text-white px-3 rounded-lg text-sm">Apply</button></div>
              {cart.couponCode && <p className="text-xs text-green-700 mt-1">Applied: {cart.couponCode}</p>}
              {msg && <p className="text-xs mt-1 text-slate-600">{msg}</p>}
            </div>
            <Link href="/checkout" className="mt-5 block text-center bg-[#FF6500] text-white py-3 rounded-xl font-semibold hover:brightness-110">Proceed to Checkout</Link>
          </div>
        </div>
      )}
    </main>
  );
}
