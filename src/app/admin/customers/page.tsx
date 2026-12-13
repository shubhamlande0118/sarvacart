"use client";
import { useEffect, useState } from "react";

interface Customer {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  role: string;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=customers", { cache: "no-store" });
      const data = await res.json();
      setCustomers(data.customers || []);
    } catch (e) {
      setErr("Failed to load customers");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function toggleActive(id: string, isActive: boolean) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_customer", userId: id, isActive: !isActive }),
      });
      if (!res.ok) throw new Error("Failed to update customer");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update customer");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Customer Management</h1>
          <p className="text-slate-600">View and manage customer accounts.</p>
        </div>
        <div className="flex gap-2">
          <input type="text" placeholder="Search by name, email, or mobile..." className="pl-10 py-2 border border-slate-300 rounded-xl text-sm focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading customers...</div>
      ) : customers.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Customer</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Email</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Mobile</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Verified</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3">
                    <div className="font-medium text-[#151C2C]">{c.fullName}</div>
                  </td>
                  <td className="p-3 text-slate-600 truncate max-w-[150px]">{c.email}</td>
                  <td className="p-3 text-slate-600">{c.mobile}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${c.emailVerified ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                      {c.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`} onClick={() => toggleActive(c.id, c.isActive)}>
                      {c.isActive ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <button onClick={() => toggleActive(c.id, c.isActive)} className="text-xs px-2 py-1 rounded border text-slate-600 hover:text-[#0755B8]" title={c.isActive ? "Suspend" : "Activate"}>
                      {c.isActive ? "Suspend" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No customers found.</div>
      )}
    </div>
  );
}