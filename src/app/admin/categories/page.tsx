"use client";
import { useEffect, useState } from "react";
import { formatINR } from "@/lib/utils";

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  isActive: boolean;
  sortOrder: number;
  children?: Category[];
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({
    id: "", name: "", slug: "", description: "", parentId: "", isActive: true, sortOrder: "0",
  });
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=categories", { cache: "no-store" });
      const data = await res.json();
      setCategories(data.categories || []);
    } catch (e) {
      setErr("Failed to load categories");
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
          action: editing ? "update_category" : "create_category",
          category: {
            ...form,
            id: editing ? form.id : undefined,
            parentId: form.parentId || null,
            sortOrder: Number(form.sortOrder || 0),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save category");
      setOpen(false);
      setEditing(false);
      setForm({ id: "", name: "", slug: "", description: "", parentId: "", isActive: true, sortOrder: "0" });
      setMsg("Category saved successfully");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to save category");
    }
  }

  async function toggleActive(id: string, active: boolean) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_category", category: { id, isActive: !active } }),
      });
      if (!res.ok) throw new Error("Failed to update category");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update category");
    }
  }

  async function archiveCategory(id: string) {
    if (!confirm("Are you sure you want to archive this category?")) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive_category", categoryId: id }),
      });
      if (!res.ok) throw new Error("Failed to archive category");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to archive category");
    }
  }

  async function editCategory(c: Category) {
    setEditing(true);
    setForm({
      id: c.id, name: c.name, slug: c.slug, description: c.description || "",
      parentId: c.parentId || "", isActive: c.isActive, sortOrder: String(c.sortOrder),
    });
    setOpen(true);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Category Management</h1>
          <p className="text-slate-600">Create, edit, and manage product categories.</p>
        </div>
        <button onClick={() => { setEditing(false); setForm({ id: "", name: "", slug: "", description: "", parentId: "", isActive: true, sortOrder: "0" }); setOpen(true); }} className="bg-[#0755B8] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:brightness-110 flex items-center gap-2">
          Add Category
        </button>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading categories...</div>
      ) : categories.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200">
                <tr>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Category</th>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Slug</th>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Parent</th>
                  <th className="p-3 text-center text-slate-500 text-sm font-medium">Sort Order</th>
                  <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                  <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.filter((c) => !c.parentId).map((cat) => (
                  <tr key={cat.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <div className="font-medium text-[#151C2C]">{cat.name}</div>
                      {cat.children && cat.children.length > 0 && (
                        <div className="text-xs text-slate-400 mt-1">{cat.children.length} subcategory{cat.children.length !== 1 ? "ies" : ""}</div>
                      )}
                    </td>
                    <td className="p-3 text-slate-600">{cat.slug}</td>
                    <td className="p-3 text-slate-600">{cat.parentId ? "Subcategory" : "Top Level"}</td>
                    <td className="p-3 text-center">{cat.sortOrder}</td>
                    <td className="p-3 text-center">
                      <span className={cat.isActive ? "px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700" : "px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700"} onClick={() => toggleActive(cat.id, cat.isActive)}>
                        {cat.isActive ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => editCategory(cat)} className="p-2 text-slate-600 hover:text-[#0755B8] hover:bg-slate-100 rounded-lg" title="Edit">Edit</button>
                        <button onClick={() => archiveCategory(cat.id)} className="p-2 text-slate-600 hover:text-[#EF4444] hover:bg-red-50 rounded-lg" title="Archive">Archive</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {categories.filter((c) => c.parentId).map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 pl-8">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#0755B8]" />
                        <div className="font-medium text-[#151C2C]">{sub.name}</div>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">{sub.slug}</td>
                    <td className="p-3 text-slate-600">{categories.find((c) => c.id === sub.parentId)?.name}</td>
                    <td className="p-3 text-center">{sub.sortOrder}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${sub.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`} onClick={() => toggleActive(sub.id, sub.isActive)}>
                        {sub.isActive ? 'Active' : 'Archived'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => editCategory(sub)} className="p-2 text-slate-600 hover:text-[#0755B8] hover:bg-slate-100 rounded-lg" title="Edit">Edit</button>
                        <button onClick={() => archiveCategory(sub.id)} className="p-2 text-slate-600 hover:text-[#EF4444] hover:bg-red-50 rounded-lg" title="Archive">Archive</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No categories found.</div>
      )}

      <div className={`fixed inset-0 z-50 ${!open ? "hidden" : ""}`} aria-hidden={!open}>
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div className="fixed left-[50%] top-[1/4] -translate-x-1/2 w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-[#151C2C]">{editing ? "Edit Category" : "Add Category"}</h2>
            <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-[#151C2C]">×</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Category Name <span className="text-red-500">*</span></label>
              <input required value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Slug <span className="text-red-500">*</span></label>
              <input required value={form.slug || ""} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="category-slug" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Description</label>
              <textarea value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" rows={3} placeholder="Category description..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Parent Category</label>
              <select value={form.parentId || ""} onChange={(e) => setForm({ ...form, parentId: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]">
                <option value="">Top Level Category</option>
                {categories.filter((c) => !c.parentId).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Sort Order</label>
              <input type="number" value={form.sortOrder || "0"} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="0" />
            </div>
            <div className="flex items-center gap-2 pt-2">
              <input type="checkbox" checked={form.isActive === true || form.isActive === undefined} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              <label className="text-sm text-[#151C2C]">Active</label>
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-medium text-[#151C2C] hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-[#071A36] text-white rounded-xl text-sm font-medium hover:bg-[#0755B8]">Save Category</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}