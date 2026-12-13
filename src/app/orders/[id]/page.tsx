"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { formatINR } from "@/lib/utils";

const steps = ["Pending","Confirmed","Processing","Packed","Shipped","Out for Delivery","Delivered"];

export default function OrderDetailPage() {
  const params = useParams<{id:string}>();
  const [data,setData]=useState<any>(null); const [loading,setLoading]=useState(true); const [msg,setMsg]=useState<string|null>(null);
  async function load(){ const res=await fetch(`/api/orders/${params.id}`); if(res.status===401){ window.location.href='/login?next=/orders'; return; } const d=await res.json(); setData(d); setLoading(false); }
  useEffect(()=>{ if(params?.id) load(); /* eslint-disable-next-line */ },[params?.id]);
  async function action(act:string){ setMsg(null); const res=await fetch(`/api/orders/${params.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:act})}); const d=await res.json(); if(!res.ok){setMsg(d.error||'Failed');} else {setMsg('Updated'); load();} }
  if(loading) return <main className="container-page py-10">Loading order...</main>;
  if(!data?.order) return <main className="container-page py-10">Order not found.</main>;
  const {order, items} = data;
  const addr = order.addressSnapshot || {};
  const currentIdx = steps.indexOf(order.status);
  return (
    <main className="container-page py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">{order.orderNumber}</h1><p className="text-slate-600">Placed on {new Date(order.createdAt).toLocaleString('en-IN')}</p></div>
        <span className="px-4 py-1.5 rounded-full bg-blue-50 text-[#0755B8] font-semibold">{order.status}</span>
      </div>
      {msg && <div className="bg-blue-50 text-blue-800 px-4 py-2 rounded-lg">{msg}</div>}
      <section className="bg-white rounded-2xl border p-5">
        <h2 className="font-semibold mb-4">Order Tracking</h2>
        <div className="grid grid-cols-2 md:grid-cols-7 gap-2 text-xs">
          {steps.map((s,i)=>{ const done = currentIdx>=i && currentIdx!==-1; return <div key={s} className={`rounded-lg p-2 text-center border ${done?'bg-green-50 border-green-200 text-green-800':'bg-slate-50 border-slate-200 text-slate-500'}`}>{s}</div>; })}
        </div>
        {['Cancelled','Return Requested','Returned','Refund Initiated','Refunded'].includes(order.status) && <p className="mt-3 text-sm font-medium">Status: {order.status}</p>}
      </section>
      <div className="grid md:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border p-5">
          <h2 className="font-semibold mb-3">Items</h2>
          <div className="space-y-3">{items.map((it:any)=>(<div key={it.id} className="flex justify-between text-sm"><span>{it.titleSnapshot} × {it.quantity}</span><span>{formatINR(it.lineTotal)}</span></div>))}</div>
          <hr className="my-3"/>
          <div className="space-y-1 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div><div className="flex justify-between"><span>Discount</span><span>-{formatINR(order.discountAmount)}</span></div><div className="flex justify-between"><span>Shipping</span><span>{formatINR(order.shippingFee)}</span></div><div className="flex justify-between font-bold"><span>Total</span><span>{formatINR(order.totalAmount)}</span></div></div>
          <p className="mt-3 text-sm text-slate-600">Payment: {order.paymentMethod} ({order.paymentStatus})</p>
        </section>
        <section className="bg-white rounded-2xl border p-5">
          <h2 className="font-semibold mb-3">Delivery Address</h2>
          <div className="text-sm text-slate-700 space-y-1">
            <p className="font-medium text-[#151C2C]">{addr.fullName} ({addr.addressType})</p>
            <p>{addr.house}, {addr.street}</p>
            {addr.landmark && <p>Landmark: {addr.landmark}</p>}
            <p>{addr.city}, {addr.district}, {addr.state} - {addr.pincode}</p>
            <p>{addr.country}</p>
            <p>Mobile: {addr.mobile}</p>
          </div>
          <div className="mt-5 flex gap-2">
            {['Pending','Confirmed','Processing'].includes(order.status) && <button onClick={()=>action('cancel')} className="border border-red-300 text-red-700 px-4 py-2 rounded-lg text-sm">Cancel Order</button>}
            {order.status==='Delivered' && <button onClick={()=>action('return')} className="border border-[#0755B8] text-[#0755B8] px-4 py-2 rounded-lg text-sm">Request Return</button>}
          </div>
        </section>
      </div>
    </main>
  );
}
