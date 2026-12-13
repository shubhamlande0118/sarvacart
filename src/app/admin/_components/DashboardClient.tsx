"use client";
import Link from "next/link";
import { useState, useEffect } from "react";

const STATS = [
  { label: "Total Revenue", key: "revenue", value: "₹0", icon: "₹", color: "text-[#0755B8]" },
  { label: "Total Orders", key: "orders", value: "0", icon: "#", color: "text-[#FF6500]" },
  { label: "Total Customers", key: "customers", value: "0", icon: "👥", color: "text-[#071A36]" },
  { label: "Total Products", key: "products", value: "0", icon: "📦", color: "text-[#0755B8]" },
  { label: "Pending Orders", key: "pending", value: "0", icon: "⏳", color: "text-[#FF6500]" },
  { label: "Delivered Orders", key: "delivered", value: "0", icon: "✅", color: "text-[#16A34A]" },
  { label: "Cancelled Orders", key: "cancelled", value: "0", icon: "❌", color: "text-[#EF4444]" },
  { label: "Pending Payments", key: "pendingPayments", value: "0", icon: "💳", color: "text-[#FF6500]" },
  { label: "Low Stock", key: "lowStock", value: "0", icon: "⚠️", color: "text-[#EF4444]" },
  { label: "Return Requests", key: "returnRequests", value: "0", icon: "↩️", color: "text-[#FF6500]" },
  { label: "Refunds", key: "refunds", value: "0", icon: "💸", color: "text-[#EF4444]" },
];

interface DashboardClientProps {
  user: { fullName: string; email: string; role: string };
}

export default function DashboardClient({ user }: DashboardClientProps) {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [recentCustomers, setRecentCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin?resource=stats", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load stats");
        const data = await res.json();
        if (!cancelled) {
          setStats(data.stats || {});
          setRecentOrders(data.recentOrders || []);
          setRecentCustomers(data.recentCustomers || []);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load dashboard data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Dashboard</h1>
          <p className="text-slate-600">{loading ? "Loading your store overview..." : `Welcome back, ${user.fullName}. Here is your store overview.`}</p>
        </div>
        <Link href="/admin/orders" className="bg-[#0755B8] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:brightness-110">Manage Orders</Link>
      </div>

      {loading ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(11)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                <div className="h-4 bg-slate-200 rounded w-[33%] mb-2 animate-pulse" />
                <div className="h-6 bg-slate-200 rounded w-full animate-pulse" />
                <div className="h-4 bg-slate-200 rounded w-[50%] animate-pulse" />
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="bg-white rounded-2xl border border-slate-200 p-6 h-64 flex flex-col justify-center items-center">
              <div className="h-4 bg-slate-200 rounded w-[50%] animate-pulse mb-4" />
              <div className="h-20 bg-slate-200 rounded w-full animate-pulse" />
            </section>
            <section className="bg-white rounded-2xl border border-slate-200 p-6 h-64 flex flex-col justify-center items-center">
              <div className="h-4 bg-slate-200 rounded w-[50%] animate-pulse mb-4" />
              <div className="h-20 bg-slate-200 rounded w-full animate-pulse" />
            </section>
          </div>
        </>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6">
          <h3 className="text-sm font-medium text-red-800">Error</h3>
          <p className="text-sm text-red-700 mt-1">{error}</p>
          <button onClick={() => window.location.reload()} className="mt-4 text-sm text-[#0755B8] underline">Retry</button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => {
              const val = stats?.[s.key] ?? 0;
              const formatted = s.key === "revenue" ? `₹${val.toLocaleString("en-IN")}` : String(val);
              return (
                <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-end justify-between mb-3">
                    <span className={`text-sm font-semibold ${s.color}`}>{s.icon}</span>
                  </div>
                  <p className="text-2xl font-bold text-[#151C2C]">{formatted}</p>
                  <p className="text-sm text-slate-500">{s.label}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-[#151C2C] mb-4">Recent Orders</h2>
              <div className="overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-2 font-medium">Order #</th>
                      <th className="pb-2 font-medium">Customer</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 font-medium text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentOrders.length ? recentOrders.map((o: any) => (
                      <tr key={o.id} className="hover:bg-slate-50">
                        <td className="py-2 text-slate-700 font-medium">{o.orderNumber}</td>
                        <td className="py-2 text-slate-600 truncate max-w-[140px]">Customer</td>
                        <td className="py-2"><span className={`px-2 py-0.5 rounded text-xs font-medium ${o.status === 'Delivered' ? 'bg-green-100 text-green-700' : o.status === 'Cancelled' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{o.status}</span></td>
                        <td className="py-2 text-right text-slate-700 font-medium">₹{Number(o.totalAmount || 0).toLocaleString()}</td>
                      </tr>
                    )) : <tr><td colSpan={4} className="py-6 text-center text-slate-500">No orders yet.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-[#151C2C] mb-4">Recent Customers</h2>
              <div className="space-y-3">
                {recentCustomers.length ? recentCustomers.map((c: any) => (
                  <div key={c.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition">
                    <div className="w-8 h-8 rounded-full bg-[#0755B8] flex items-center justify-center text-white text-xs font-bold">{c.fullName.charAt(0)}</div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-[#151C2C] truncate">{c.fullName}</p>
                      <p className="text-xs text-slate-500 truncate">{c.email}</p>
                    </div>
                    <span className={`text-xs font-medium rounded-full px-2 py-0.5 ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{c.isActive ? 'Active' : 'Suspended'}</span>
                  </div>
                )) : <p className="text-slate-500 text-center py-6">No customers yet.</p>}
              </div>
            </section>
          </div>

          <section className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-lg font-bold text-[#151C2C] mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { name: "Add Product", href: "/admin/products" },
                { name: "Manage Categories", href: "/admin/categories" },
                { name: "Update Stock", href: "/admin/inventory" },
                { name: "Create Coupon", href: "/admin/coupons" },
              ].map((a) => (
                <Link key={a.name} href={a.href} className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-3 text-sm text-[#151C2C] hover:bg-[#0755B8] hover:text-white transition">
                  <span className="w-6 h-6 rounded-full bg-[#F7F8FC] flex items-center justify-center text-xs font-bold">+</span>
                  {a.name}
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
