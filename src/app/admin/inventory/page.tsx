"use client";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

interface Product {
  id: string;
  title: string;
  sku: string;
  stock: number;
  isActive: boolean;
}

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=inventory", { cache: "no-store" });
      const data = await res.json();
      setInventory(data.inventory || []);
    } catch (e) {
      setErr("Failed to load inventory");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function adjustStock(id: string, change: number, reason: string) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_variant_stock", variantId: id, change, reason }),
      });
      if (!res.ok) throw new Error("Failed to update stock");
      setMsg("Stock updated successfully");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update stock");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Inventory Management</h1>
          <p className="text-slate-600">Track stock levels and manage inventory adjustments.</p>
        </div>
        <div className="flex gap-2">
          <input type="text" placeholder="Search products..." className="pl-10 py-2 border border-slate-300 rounded-xl text-sm focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading inventory...</div>
      ) : inventory.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Product</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">SKU</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Stock Level</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventory.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3">
                    <div className="font-medium text-[#151C2C]">{p.title}</div>
                    <div className="text-xs text-slate-500">{p.sku}</div>
                  </td>
                  <td className="p-3 text-center font-medium">
                    <span className={p.stock <= 5 ? "px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-700" : p.stock <= 20 ? "px-2 py-1 rounded text-xs font-medium bg-amber-100 text-amber-700" : "px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-700"}>
                      {p.stock} units
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => adjustStock(p.id, 1, "restock")}
                        className="p-2 text-[#16A34A] hover:bg-green-50 rounded-lg" title="Add Stock"
                      >
                        Add
                      </button>
                      <button
                        onClick={() => adjustStock(p.id, -1, "damage")}
                        className="p-2 text-[#EF4444] hover:bg-red-50 rounded-lg" title="Remove Stock"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No low-stock items found.</div>
      )}
    </div>
  );
}