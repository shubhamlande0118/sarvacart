"use client";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

interface Refund {
  id: string;
  orderId: string;
  returnId: string | null;
  userId: string;
  amount: string;
  status: string;
  reference: string | null;
  createdAt: string;
}

export default function AdminRefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=refunds", { cache: "no-store" });
      const data = await res.json();
      setRefunds(data.refunds || []);
    } catch (e) {
      setErr("Failed to load refunds");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function updateStatus(id: string, status: string, reference: string = "") {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_refund", refundId: id, status, reference }),
      });
      if (!res.ok) throw new Error("Failed to update refund");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update refund");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Refund Management</h1>
          <p className="text-slate-600">Process and track customer refunds.</p>
        </div>
        <div className="flex gap-2">
          <input type="text" placeholder="Search by order ID..." className="pl-10 py-2 border border-slate-300 rounded-xl text-sm focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading refunds...</div>
      ) : refunds.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Order #</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Amount</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {refunds.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3 font-medium text-[#151C2C]">{r.orderId}</td>
                  <td className="p-3 text-right font-medium">{formatINR(r.amount)}</td>
                  <td className="p-3 text-center">
                    <select value={r.status} onChange={(e) => updateStatus(r.id, e.target.value)} className="border border-slate-300 rounded px-2 py-1 text-xs bg-white focus:border-[#0755B8] focus:outline-none">
                      {["Pending", "Initiated", "Processed", "Failed"].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button className="text-xs px-2 py-1 rounded border text-slate-600 hover:text-[#0755B8]" title="View Details">View</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No refunds found.</div>
      )}
    </div>
  );
}