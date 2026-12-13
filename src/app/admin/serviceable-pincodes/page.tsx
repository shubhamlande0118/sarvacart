"use client";
import { useEffect, useState } from "react";

interface Pincode {
  id: string;
  pincode: string;
  city: string | null;
  state: string | null;
  isServiceable: boolean;
  codAvailable: boolean;
  createdAt: string;
}

export default function AdminServiceablePincodesPage() {
  const [pincodes, setPincodes] = useState<Pincode[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({
    id: "", pincode: "", city: "", state: "", isServiceable: true, codAvailable: true,
  });
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=serviceable-pincodes", { cache: "no-store" });
      const data = await res.json();
      setPincodes(data.pincodes || []);
    } catch (e) {
      setErr("Failed to load serviceable PIN codes");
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
          action: editing ? "update_serviceable_pincode" : "create_serviceable_pincode",
          pincode: {
            ...form,
            id: editing ? form.id : undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save PIN code");
      setOpen(false);
      setEditing(false);
      setForm({ id: "", pincode: "", city: "", state: "", isServiceable: true, codAvailable: true });
      setMsg("PIN code saved successfully");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to save PIN code");
    }
  }

  async function toggleActive(id: string, active: boolean) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_serviceable_pincode", pincodeId: id, isServiceable: !active }),
      });
      if (!res.ok) throw new Error("Failed to update PIN code");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update PIN code");
    }
  }

  async function archivePincode(id: string) {
    if (!confirm("Are you sure you want to archive this PIN code?")) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive_serviceable_pincode", pincodeId: id }),
      });
      if (!res.ok) throw new Error("Failed to archive PIN code");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to archive PIN code");
    }
  }

  async function editPincode(p: Pincode) {
    setEditing(true);
    setForm({ id: p.id, pincode: p.pincode, city: p.city || "", state: p.state || "", isServiceable: p.isServiceable, codAvailable: p.codAvailable });
    setOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Serviceable PIN Codes</h1>
          <p className="text-slate-600">Manage delivery serviceable PIN codes for your store.</p>
        </div>
        <button onClick={() => { setEditing(false); setForm({ id: "", pincode: "", city: "", state: "", isServiceable: true, codAvailable: true }); setOpen(true); }} className="bg-[#0755B8] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:brightness-110 flex items-center gap-2">
          Add PIN Code
        </button>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading PIN codes...</div>
      ) : pincodes.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">PIN Code</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">City</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">State</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Serviceable</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">COD Available</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pincodes.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3 font-medium text-[#151C2C]">{p.pincode}</td>
                  <td className="p-3 text-slate-600">{p.city || "-"}</td>
                  <td className="p-3 text-slate-600">{p.state || "-"}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${p.isServiceable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`} onClick={() => toggleActive(p.id, p.isServiceable)}>
                      {p.isServiceable ? 'Serviceable' : 'Not Serviceable'}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${p.codAvailable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {p.codAvailable ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => editPincode(p)} className="p-2 text-slate-600 hover:text-[#0755B8] hover:bg-slate-100 rounded-lg" title="Edit">Edit</button>
                      <button onClick={() => archivePincode(p.id)} className="p-2 text-slate-600 hover:text-[#EF4444] hover:bg-red-50 rounded-lg" title="Archive">Archive</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No serviceable PIN codes configured.</div>
      )}

      <div className={`fixed inset-0 z-50 ${!open ? "hidden" : ""}`} aria-hidden={!open}>
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div className="fixed left-[50%] top-[1/4] -translate-x-1/2 w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-[#151C2C]">{editing ? "Edit PIN Code" : "Add PIN Code"}</h2>
            <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-[#151C2C]">×</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">PIN Code <span className="text-red-500">*</span></label>
              <input required value={form.pincode || ""} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" maxLength={6} placeholder="110001" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">City</label>
              <input value={form.city || ""} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="City" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">State</label>
              <input value={form.state || ""} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="State" />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={form.isServiceable === true || form.isServiceable === undefined} onChange={(e) => setForm({ ...form, isServiceable: e.target.checked })} />
              <label className="text-sm text-[#151C2C]">Serviceable for delivery</label>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={form.codAvailable === true || form.codAvailable === undefined} onChange={(e) => setForm({ ...form, codAvailable: e.target.checked })} />
              <label className="text-sm text-[#151C2C]">Cash on Delivery available</label>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-medium text-[#151C2C] hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-[#071A36] text-white rounded-xl text-sm font-medium hover:bg-[#0755B8]">Save PIN Code</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}