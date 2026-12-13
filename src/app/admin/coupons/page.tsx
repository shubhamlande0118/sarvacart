"use client";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: string;
  minOrderAmount: string;
  maxDiscount: string | null;
  expiresAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  firstOrderOnly: boolean;
  createdAt: string;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({
    id: "", code: "", description: "", discountType: "percentage", discountValue: "",
    minOrderAmount: "", maxDiscount: "", expiresAt: "", isActive: true,
    usageLimit: "", firstOrderOnly: false,
  });
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=coupons", { cache: "no-store" });
      const data = await res.json();
      setCoupons(data.coupons || []);
    } catch (e) {
      setErr("Failed to load coupons");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function save() {
    setErr(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: editing ? "update_coupon" : "create_coupon",
          coupon: {
            ...form,
            id: editing ? form.id : undefined,
            discountValue: Number(form.discountValue || 0),
            minOrderAmount: Number(form.minOrderAmount || 0),
            maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
            expiresAt: form.expiresAt || null,
            usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
            firstOrderOnly: form.firstOrderOnly === true || form.firstOrderOnly === "true",
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save coupon");
      setOpen(false);
      setEditing(false);
      setForm({ id: "", code: "", description: "", discountType: "percentage", discountValue: "", minOrderAmount: "", maxDiscount: "", expiresAt: "", isActive: true, usageLimit: "", firstOrderOnly: false });
      setMsg("Coupon saved successfully");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to save coupon");
    }
  }

  async function toggleActive(id: string, active: boolean) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_coupon", couponId: id, isActive: !active }),
      });
      if (!res.ok) throw new Error("Failed to update coupon");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update coupon");
    }
  }

  async function editCoupon(c: Coupon) {
    setEditing(true);
    setForm({
      id: c.id, code: c.code, description: c.description || "", discountType: c.discountType,
      discountValue: c.discountValue, minOrderAmount: c.minOrderAmount, maxDiscount: c.maxDiscount || "",
      expiresAt: c.expiresAt || "", isActive: c.isActive, usageLimit: c.usageLimit || "",
      firstOrderOnly: c.firstOrderOnly,
    });
    setOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Coupon Management</h1>
          <p className="text-slate-600">Create and manage discount coupons and promotions.</p>
        </div>
        <button onClick={() => { setEditing(false); setForm({ id: "", code: "", description: "", discountType: "percentage", discountValue: "", minOrderAmount: "", maxDiscount: "", expiresAt: "", isActive: true, usageLimit: "", firstOrderOnly: false }); setOpen(true); }} className="bg-[#0755B8] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:brightness-110 flex items-center gap-2">
          Add Coupon
        </button>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading coupons...</div>
      ) : coupons.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Code</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Description</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Type</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Value</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Min Order</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3 font-medium text-[#151C2C]">{c.code}</td>
                  <td className="p-3 text-slate-600">{c.description || "-"}</td>
                  <td className="p-3 text-slate-600">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${c.discountType === 'percentage' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                      {c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                    </span>
                  </td>
                  <td className="p-3 text-right">{Number(c.minOrderAmount || 0) > 0 ? `₹${Number(c.minOrderAmount)}` : "None"}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`} onClick={() => toggleActive(c.id, c.isActive)}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => editCoupon(c)} className="p-2 text-slate-600 hover:text-[#0755B8] hover:bg-slate-100 rounded-lg" title="Edit">Edit</button>
                      <button onClick={() => toggleActive(c.id, c.isActive)} className="p-2 text-slate-600 hover:text-[#EF4444] hover:bg-red-50 rounded-lg" title={c.isActive ? "Deactivate" : "Activate"}>{c.isActive ? "Deactivate" : "Activate"}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No coupons found.</div>
      )}

      <div className={`fixed inset-0 z-50 ${!open ? "hidden" : ""}`} aria-hidden={!open}>
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div className="fixed left-[50%] top-[1/4] -translate-x-1/2 w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-[#151C2C]">{editing ? "Edit Coupon" : "Add Coupon"}</h2>
            <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-[#151C2C]">×</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Coupon Code <span className="text-red-500">*</span></label>
              <input required value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="WELCOME10" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Description</label>
              <input value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="10% off first order" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Discount Type</label>
              <select value={form.discountType || "percentage"} onChange={(e) => setForm({ ...form, discountType: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Discount Value <span className="text-red-500">*</span></label>
              <input required type="number" value={form.discountValue || ""} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="0" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Minimum Order Amount (₹)</label>
              <input type="number" value={form.minOrderAmount || ""} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="0" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Max Discount (₹) - Optional</label>
              <input type="number" value={form.maxDiscount || ""} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="Optional cap" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Expiry Date</label>
              <input type="date" value={form.expiresAt || ""} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Usage Limit - Optional</label>
              <input type="number" value={form.usageLimit || ""} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="Max uses" />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={form.firstOrderOnly === true || form.firstOrderOnly === "true"} onChange={(e) => setForm({ ...form, firstOrderOnly: e.target.checked })} />
              <label className="text-sm text-[#151C2C]">First order only</label>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={form.isActive === true || form.isActive === undefined} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              <label className="text-sm text-[#151C2C]">Active</label>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-medium text-[#151C2C] hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-[#071A36] text-white rounded-xl text-sm font-medium hover:bg-[#0755B8]">Save Coupon</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}