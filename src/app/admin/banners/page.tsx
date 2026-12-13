"use client";
import { useEffect, useState } from "react";

interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  placement: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({
    id: "", title: "", subtitle: "", imageUrl: "", ctaText: "", ctaLink: "",
    placement: "home", isActive: true, sortOrder: "0",
  });
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=banners", { cache: "no-store" });
      const data = await res.json();
      setBanners(data.banners || []);
    } catch (e) {
      setErr("Failed to load banners");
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
          action: editing ? "update_banner" : "create_banner",
          banner: {
            ...form,
            id: editing ? form.id : undefined,
            sortOrder: Number(form.sortOrder || 0),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save banner");
      setOpen(false);
      setEditing(false);
      setForm({ id: "", title: "", subtitle: "", imageUrl: "", ctaText: "", ctaLink: "", placement: "home", isActive: true, sortOrder: "0" });
      setMsg("Banner saved successfully");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to save banner");
    }
  }

  async function toggleActive(id: string, active: boolean) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_banner", banner: { id, isActive: !active } }),
      });
      if (!res.ok) throw new Error("Failed to update banner");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update banner");
    }
  }

  async function archiveBanner(id: string) {
    if (!confirm("Are you sure you want to archive this banner?")) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_banner", bannerId: id }),
      });
      if (!res.ok) throw new Error("Failed to archive banner");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to archive banner");
    }
  }

  async function editBanner(b: Banner) {
    setEditing(true);
    setForm({
      id: b.id, title: b.title, subtitle: b.subtitle || "", imageUrl: b.imageUrl || "",
      ctaText: b.ctaText || "", ctaLink: b.ctaLink || "", placement: b.placement,
      isActive: b.isActive, sortOrder: String(b.sortOrder),
    });
    setOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Banner Management</h1>
          <p className="text-slate-600">Create and manage homepage and promotional banners.</p>
        </div>
        <button onClick={() => { setEditing(false); setForm({ id: "", title: "", subtitle: "", imageUrl: "", ctaText: "", ctaLink: "", placement: "home", isActive: true, sortOrder: "0" }); setOpen(true); }} className="bg-[#0755B8] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:brightness-110 flex items-center gap-2">
          Add Banner
        </button>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading banners...</div>
      ) : banners.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200">
                <tr>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Title</th>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Placement</th>
                  <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                  <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {banners.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <div className="font-medium text-[#151C2C]">{b.title}</div>
                      {b.subtitle && <div className="text-xs text-slate-500">{b.subtitle}</div>}
                    </td>
                    <td className="p-3 text-slate-600 capitalize">{b.placement}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${b.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`} onClick={() => toggleActive(b.id, b.isActive)}>
                        {b.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => editBanner(b)} className="p-2 text-slate-600 hover:text-[#0755B8] hover:bg-slate-100 rounded-lg" title="Edit">Edit</button>
                        <button onClick={() => archiveBanner(b.id)} className="p-2 text-slate-600 hover:text-[#EF4444] hover:bg-red-50 rounded-lg" title="Archive">Archive</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No banners found.</div>
      )}

      <div className={`fixed inset-0 z-50 ${!open ? "hidden" : ""}`} aria-hidden={!open}>
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div className="fixed left-[50%] top-[1/4] -translate-x-1/2 w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-[#151C2C]">{editing ? "Edit Banner" : "Add Banner"}</h2>
            <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-[#151C2C]">×</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Title <span className="text-red-500">*</span></label>
              <input required value={form.title || ""} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Subtitle</label>
              <input value={form.subtitle || ""} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="Subtitle..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Image URL</label>
              <input value={form.imageUrl || ""} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">CTA Text</label>
              <input value={form.ctaText || ""} onChange={(e) => setForm({ ...form, ctaText: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="Shop Now" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">CTA Link</label>
              <input value={form.ctaLink || ""} onChange={(e) => setForm({ ...form, ctaLink: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="/products" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Placement</label>
              <select value={form.placement || "home"} onChange={(e) => setForm({ ...form, placement: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]">
                <option value="home">Homepage</option>
                <option value="promo">Promotional</option>
                <option value="category">Category</option>
              </select>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={form.isActive === true || form.isActive === undefined} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              <label className="text-sm text-[#151C2C]">Active</label>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-medium text-[#151C2C] hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-[#071A36] text-white rounded-xl text-sm font-medium hover:bg-[#0755B8]">Save Banner</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}