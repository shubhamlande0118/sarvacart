"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";

export default function OrdersPage() {
  const [orders,setOrders]=useState<any[]>([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{ (async()=>{ const res=await fetch('/api/orders'); if(res.status===401){ window.location.href='/login?next=/orders'; return; } const d=await res.json(); setOrders(d.orders||[]); setLoading(false); })(); },[]);
  if(loading) return <main className="container-page py-10">Loading orders...</main>;
  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">My Orders</h1>
      {orders.length===0 ? <div className="bg-white rounded-2xl border p-10 text-center">No orders yet. <Link href="/products" className="text-[#0755B8] font-medium">Start shopping</Link></div> : (
        <div className="space-y-4">
          {orders.map(o=> (
            <Link key={o.id} href={`/orders/${o.id}`} className="block bg-white rounded-2xl border p-5 hover:shadow-md transition">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><div className="font-semibold">{o.orderNumber}</div><div className="text-sm text-slate-500">{new Date(o.createdAt).toLocaleString('en-IN')}</div></div>
                <div className="text-sm"><span className="px-3 py-1 rounded-full bg-blue-50 text-[#0755B8] font-medium">{o.status}</span></div>
                <div className="font-bold">{formatINR(o.totalAmount)}</div>
              </div>
              <div className="mt-2 text-sm text-slate-600">Payment: {o.paymentMethod} • {o.paymentStatus}</div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
