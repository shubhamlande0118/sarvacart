"use client";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  addressSnapshot: any;
  subtotal: string;
  discountAmount: string;
  shippingFee: string;
  taxAmount: string;
  totalAmount: string;
  couponCode: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState("all");

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=orders", { cache: "no-store" });
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (e) {
      setErr("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function updateStatus(id: string, status: string) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_order_status", orderId: id, status }),
      });
      if (!res.ok) throw new Error("Failed to update order status");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update order");
    }
  }

  const STATUS_ORDER: string[] = ["Pending", "Confirmed", "Processing", "Packed", "Shipped", "Out for Delivery", "Delivered", "Cancelled", "Return Requested", "Return Approved", "Returned", "Refund Initiated", "Refunded", "Refund Failed"];

  const filtered = orders.filter(o => filterStatus === "all" || o.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Order Management</h1>
          <p className="text-slate-600">View and manage all customer orders.</p>
        </div>
        <div className="flex gap-2">
          <input type="text" placeholder="Search order number..." className="pl-10 py-2 border border-slate-300 rounded-xl text-sm focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="border border-slate-300 rounded-xl px-3 py-2 text-sm focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]">
            <option value="all">All Status</option>
            {STATUS_ORDER.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading orders...</div>
      ) : filtered.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Order #</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Date</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Total</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Payment</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3">
                    <div className="font-medium text-[#151C2C]">{o.orderNumber}</div>
                    <div className="text-xs text-slate-500">{new Date(o.createdAt).toLocaleDateString("en-IN")}</div>
                  </td>
                  <td className="p-3 text-right font-medium">{formatINR(o.totalAmount)}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${o.paymentMethod === 'COD' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                      {o.paymentMethod}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <select value={o.status} onChange={(e) => updateStatus(o.id, e.target.value)} className="border border-slate-300 rounded px-2 py-1 text-xs bg-white focus:border-[#0755B8] focus:outline-none">
                      {STATUS_ORDER.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="p-3 text-right">
                    <button className="text-xs px-2 py-1 rounded border text-slate-600 hover:text-[#0755B8]" title="View Details">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No orders found.</div>
      )}
    </div>
  );
}