"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";
const steps = ["Pending","Confirmed","Processing","Packed","Shipped","Out for Delivery","Delivered"];
export default function OrderTrackingPage() {
  const [orders,setOrders]=useState<any[]>([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{ (async()=>{ const res=await fetch('/api/orders'); if(res.status===401){ window.location.href='/login?next=/order-tracking'; return; } const d=await res.json(); setOrders(d.orders||[]); setLoading(false); })(); },[]);
  if(loading) return <main className="container-page py-10">Loading tracking...</main>;
  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">Order Tracking</h1>
      {orders.length===0 ? <div className="bg-white rounded-2xl border p-10 text-center">No orders to track.</div> : (
        <div className="space-y-4">
          {orders.map(o=>{ const idx=steps.indexOf(o.status); return (
            <div key={o.id} className="bg-white rounded-2xl border p-5">
              <div className="flex flex-wrap justify-between gap-2 mb-3"><div><div className="font-semibold">{o.orderNumber}</div><div className="text-sm text-slate-500">{new Date(o.createdAt).toLocaleString('en-IN')} • {formatINR(o.totalAmount)}</div></div><Link href={`/orders/${o.id}`} className="text-[#0755B8] font-medium text-sm">View details</Link></div>
              <div className="grid grid-cols-2 md:grid-cols-7 gap-2 text-xs">{steps.map((s,i)=> <div key={s} className={`rounded-lg p-2 text-center border ${idx>=i&&idx!==-1?'bg-green-50 border-green-200 text-green-800':'bg-slate-50 border-slate-200 text-slate-500'}`}>{s}</div>)}</div>
              {['Cancelled','Return Requested','Returned','Refund Initiated','Refunded'].includes(o.status) && <p className="mt-2 text-sm font-medium">Current status: {o.status}</p>}
            </div>
          );})}
        </div>
      )}
    </main>
  );
}
