"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/utils";

export default function ReturnsPage() {
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderId, setOrderId] = useState("");
  const [reason, setReason] = useState("");
  const [items, setItems] = useState<string[]>([]);

  async function load() {
    const res = await fetch("/api/returns", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/login?next=/returns"; return; }
    const data = await res.json();
    setReturns(data.returns || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function createReturn(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/returns", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, reason, items: [] }),
    });
    if (res.ok) { load(); setOrderId(""); setReason(""); setItems([]); }
  }

  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">Return Requests</h1>
      <div className="grid lg:grid-cols-[420px_1fr] gap-6">
        <div className="bg-white rounded-2xl border p-5">
          <h2 className="font-semibold text-lg mb-3">Request a Return</h2>
          <p className="text-xs text-slate-500 mb-3">Returns allowed on delivered orders.</p>
          <form onSubmit={createReturn} className="space-y-3 text-sm">
            <div><label className="block font-medium">Order ID</label><input required value={orderId} onChange={e=>setOrderId(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2" placeholder="Order ID"/></div>
            <div><label className="block font-medium">Reason</label><textarea required value={reason} onChange={e=>setReason(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2" rows={3} placeholder="Why are you returning this item?"/></div>
            <button className="bg-[#0755B8] text-white px-5 py-2.5 rounded-xl font-semibold w-full">Submit Request</button>
          </form>
        </div>
        <div className="space-y-3">
          {returns.length ? returns.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border p-4">
              <div className="flex justify-between mb-1"><span className="font-medium">Order {r.orderId}</span><span className={`text-xs px-2 py-0.5 rounded ${r.status==='Approved'?'bg-green-100 text-green-700':r.status==='Rejected'?'bg-red-100 text-red-700':'bg-slate-100 text-slate-600'}`}>{r.status}</span></div>
              <p className="text-sm text-slate-600">{r.reason}</p>
              <p className="text-xs text-slate-400 mt-1">{new Date(r.createdAt).toLocaleString('en-IN')}</p>
            </div>
          )) : <div className="bg-white rounded-2xl border p-8 text-center text-slate-600">No return requests.</div>}
        </div>
      </div>
    </main>
  );
}
