"use client";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

export default function RefundsPage() {
  const [refunds, setRefunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/refunds", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/login?next=/refunds"; return; }
    const data = await res.json();
    setRefunds(data.refunds || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">Refunds</h1>
      {loading ? <p>Loading...</p> : (
        <div className="space-y-3">
          {refunds.length ? refunds.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border p-4">
              <div className="flex justify-between mb-1"><span className="font-medium">Order {r.orderId}</span><span className={`text-xs px-2 py-0.5 rounded ${r.status==='Processed'?'bg-green-100 text-green-700':r.status==='Failed'?'bg-red-100 text-red-700':'bg-slate-100 text-slate-600'}`}>{r.status}</span></div>
              <div className="text-sm text-slate-600">Amount: {formatINR(r.amount)}</div>
              {r.reference && <p className="text-xs text-slate-400 mt-1">Reference: {r.reference}</p>}
              <p className="text-xs text-slate-400 mt-1">{new Date(r.createdAt).toLocaleString('en-IN')}</p>
            </div>
          )) : <div className="bg-white rounded-2xl border p-8 text-center text-slate-600">No refunds.</div>}
        </div>
      )}
    </main>
  );
}
