"use client";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

interface StoreSettings {
  id: number;
  storeName: string;
  supportEmail: string;
  supportPhone: string;
  shippingFlatRate: string;
  freeShippingThreshold: string;
  codEnabled: boolean;
  gstNumber: string | null;
  storeAddress: string | null;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<any>({});
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=settings", { cache: "no-store" });
      const data = await res.json();
      setSettings(data.settings || null);
      setForm(data.settings || {});
    } catch (e) {
      setErr("Failed to load settings");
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
        body: JSON.stringify({ action: "update_settings", settings: form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");
      setMsg("Settings saved successfully");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to save settings");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Store Settings</h1>
          <p className="text-slate-600">Configure store information, shipping, and tax settings.</p>
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading settings...</div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl">
          <h2 className="text-lg font-bold text-[#151C2C] mb-6">Store Configuration</h2>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Store Name</label>
              <input value={form.storeName || ""} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Support Email</label>
              <input type="email" value={form.supportEmail || ""} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Support Phone</label>
              <input value={form.supportPhone || ""} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Shipping Flat Rate (₹)</label>
              <input type="number" value={form.shippingFlatRate || ""} onChange={(e) => setForm({ ...form, shippingFlatRate: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Free Shipping Threshold (₹)</label>
              <input type="number" value={form.freeShippingThreshold || ""} onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">GST Number</label>
              <input value={form.gstNumber || ""} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="GSTIN" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Store Address</label>
              <textarea value={form.storeAddress || ""} onChange={(e) => setForm({ ...form, storeAddress: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" rows={3} placeholder="Store address..." />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={form.codEnabled === true || form.codEnabled === undefined} onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })} />
              <label className="text-sm text-[#151C2C]">Enable Cash on Delivery</label>
            </div>
            <div className="flex justify-end pt-4">
              <button type="submit" className="px-6 py-2 bg-[#071A36] text-white rounded-xl text-sm font-medium hover:bg-[#0755B8]">Save Settings</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}