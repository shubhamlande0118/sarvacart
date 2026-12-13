"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { formatINR } from "@/lib/utils";

const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
const ALLOWED_MIMES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

type ImageFile = {
  id: string;
  file: File | null;
  preview: string | null;
  url: string | null;
  publicId: string | null;
  alt: string;
  isPrimary: boolean;
  sortOrder: number;
  status: "pending" | "uploading" | "uploaded" | "error" | "removed";
  progress: number;
  error: string | null;
  isNew: boolean;
  dbId: string | null;
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({
    id: "", title: "", slug: "", description: "", brand: "", categoryId: "", subcategoryId: "",
    sku: "", originalPrice: "", discountedPrice: "", stock: "0", hsnCode: "",
    isActive: true, isFeatured: false, highlights: [], specifications: {},
  });
  const [images, setImages] = useState<ImageFile[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [cloudinaryError, setCloudinaryError] = useState<string | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      setLoading(true);
      const [pr, cr] = await Promise.all([
        fetch("/api/admin?resource=products", { cache: "no-store" }),
        fetch("/api/admin?resource=categories", { cache: "no-store" }),
      ]);
      const pd = await pr.json();
      const cd = await cr.json();
      setProducts(pd.products || []);
      setCategories(cd.categories || []);
    } catch (e) {
      setErr("Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function resetForm() {
    setForm({ id: "", title: "", slug: "", description: "", brand: "", categoryId: "", subcategoryId: "", sku: "", originalPrice: "", discountedPrice: "", stock: "0", hsnCode: "", isActive: true, isFeatured: false, highlights: [], specifications: {} });
    setImages([]);
    setErr(null);
    setMsg(null);
    setCloudinaryError(null);
  }

  async function save() {
    setErr(null);
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: editing ? "update_product" : "create_product",
          product: {
            ...form,
            id: editing ? form.id : undefined,
            originalPrice: Number(form.originalPrice || 0),
            discountedPrice: Number(form.discountedPrice || 0),
            stock: Number(form.stock || 0),
          },
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to save product");
      const productId = editing ? form.id : d.product.id;

      const activeImages = images.filter((im) => im.status !== "removed");
      const removedDbIds = images.filter((im) => !im.isNew && im.dbId && im.status === "removed").map((im) => im.dbId!);
      const primaryImage = activeImages.find((im) => im.isPrimary);

      for (const img of removedDbIds) {
        await fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete_product_image", imageId: img }),
        });
      }

      const newImages = activeImages.filter((im) => im.isNew && im.status === "uploaded" && im.url);
      for (const img of newImages) {
        const ires = await fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "upload_product_image",
            productId,
            url: img.url,
            publicId: img.publicId,
            alt: img.alt,
            sortOrder: img.sortOrder,
            isPrimary: img.isPrimary,
          }),
        });
        if (!ires.ok) {
          const ed = await ires.json().catch(() => ({}));
          throw new Error(ed.error || "Failed to save product image");
        }
      }

      if (primaryImage && primaryImage.dbId) {
        await fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "set_primary_product_image", productId, imageId: primaryImage.dbId }),
        });
      }

      const ordered = activeImages
        .filter((im) => !im.isNew && im.dbId)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      if (ordered.length > 1) {
        await fetch("/api/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "reorder_product_images",
            items: ordered.map((im, i) => ({ id: im.dbId!, sortOrder: i })),
          }),
        });
      }

      setOpen(false);
      setEditing(false);
      resetForm();
      setMsg("Product saved successfully");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to save product");
    }
  }

  async function toggleActive(id: string, active: boolean) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_product", product: { id, isActive: !active } }),
      });
      if (!res.ok) throw new Error("Failed to update product");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update product");
    }
  }

  async function editProduct(p: any) {
    setEditing(true);
    setForm({
      id: p.id, title: p.title, slug: p.slug, description: p.description, brand: p.brand,
      categoryId: p.categoryId, subcategoryId: p.subcategoryId || "", sku: p.sku,
      originalPrice: p.originalPrice, discountedPrice: p.discountedPrice, stock: String(p.stock),
      hsnCode: p.hsnCode || "", isActive: p.isActive, isFeatured: p.isFeatured,
      highlights: p.highlights, specifications: p.specifications,
    });
    const imgs = (p.images || []).map((im: any, i: number) => ({
      id: `img-${im.id}`,
      file: null,
      preview: im.url,
      url: im.url,
      publicId: im.publicId || null,
      alt: im.alt || "",
      isPrimary: im.isPrimary === true,
      sortOrder: i,
      status: "uploaded" as const,
      progress: 100,
      error: null,
      isNew: false,
      dbId: im.id,
    }));
    setImages(imgs);
    setOpen(true);
  }

  async function deleteProduct(id: string) {
    if (!confirm("Archive this product?")) return;
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive_product", productId: id }),
      });
      if (!res.ok) throw new Error("Failed to archive product");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to archive product");
    }
  }

  const getStockColor = (stock: number) => {
    if (stock <= 5) return "bg-red-100 text-red-700";
    if (stock <= 20) return "bg-amber-100 text-amber-700";
    return "bg-green-100 text-green-700";
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700";
  };

  function validateFile(file: File): string | null {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_EXTENSIONS.includes(ext)) return "Only JPG, JPEG, PNG and WEBP images are allowed.";
    if (!ALLOWED_MIMES.includes(file.type)) return "Invalid file type. Please upload a valid image.";
    if (file.size > MAX_FILE_SIZE) return `File too large. Maximum size is 5 MB.`;
    return null;
  }

  function activeCount() {
    return images.filter((im) => im.status !== "removed").length;
  }

  function maxSort() {
    const active = images.filter((im) => im.status !== "removed");
    return active.length > 0 ? Math.max(...active.map((im) => im.sortOrder || 0)) : 0;
  }

  function hasPrimary() {
    return images.some((im) => im.isPrimary && im.status !== "removed");
  }

  async function handleFiles(fileList: FileList | File[]) {
    if (cloudinaryError) return;
    const files = Array.from(fileList);
    const availableSlots = MAX_IMAGES - activeCount();
    if (files.length > availableSlots) {
      setErr(`You can add at most ${availableSlots} more image(s) (limit ${MAX_IMAGES} per product).`);
      return;
    }
    for (const file of files) {
      const vErr = validateFile(file);
      if (vErr) {
        setImages((prev) => [...prev, {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file,
          preview: null,
          url: null,
          publicId: null,
          alt: file.name.replace(/\.[^/.]+$/, ""),
          isPrimary: !hasPrimary() && activeCount() === 0,
          sortOrder: maxSort() + 1,
          status: "error",
          progress: 0,
          error: vErr,
          isNew: true,
          dbId: null,
        }]);
        continue;
      }
      setImages((prev) => [...prev, {
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        preview: URL.createObjectURL(file),
        url: null,
        publicId: null,
        alt: file.name.replace(/\.[^/.]+$/, ""),
        isPrimary: !hasPrimary() && activeCount() === 0,
        sortOrder: maxSort() + 1,
        status: "pending",
        progress: 0,
        error: null,
        isNew: true,
        dbId: null,
      }]);
    }
    uploadPendingImages();
  }

  async function uploadPendingImages() {
    const pending = images.filter((im) => im.isNew && im.status === "pending" && im.file);
    if (pending.length === 0) return;
    for (const img of pending) {
      setImages((prev) => prev.map((im) => im.id === img.id ? { ...im, status: "uploading", progress: 0 } : im));
      try {
        const formData = new FormData();
        formData.append("file", img.file!);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || "Upload failed");
        setImages((prev) => prev.map((im) => im.id === img.id ? {
          ...im,
          status: "uploaded",
          progress: 100,
          url: result.url,
          publicId: result.publicId,
          error: null,
        } : im));
      } catch (e: any) {
        setImages((prev) => prev.map((im) => im.id === img.id ? {
          ...im,
          status: "error",
          progress: 0,
          error: e.message.includes("Cloudinary is not configured")
            ? "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in .env.local"
            : e.message || "Upload failed",
        } : im));
        if (e.message && e.message.includes("Cloudinary is not configured")) {
          setCloudinaryError(e.message);
        }
      }
    }
  }

  function removeImage(id: string) {
    setImages((prev) => {
      const im = prev.find((x) => x.id === id);
      if (im && im.preview && !im.isNew && im.preview.startsWith("blob:")) {
        try { URL.revokeObjectURL(im.preview); } catch {}
      }
      return prev.map((x) => x.id === id ? { ...x, status: "removed" } : x);
    });
  }

  function restoreImage(id: string) {
    setImages((prev) => prev.map((x) => x.id === id ? { ...x, status: "uploaded" } : x));
  }

  function setPrimary(id: string) {
    setImages((prev) => prev.map((x) => ({ ...x, isPrimary: x.id === id })));
  }

  function moveImage(id: string, dir: -1 | 1) {
    setImages((prev) => {
      const active = prev.filter((x) => x.status !== "removed");
      const idx = active.findIndex((x) => x.id === id);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= active.length) return prev;
      const arr = [...prev];
      const aIdx = arr.findIndex((x) => x.id === id);
      const tIdx = arr.findIndex((x) => x.id === active[target].id);
      [arr[aIdx], arr[tIdx]] = [arr[tIdx], arr[aIdx]];
      const sorted = arr.filter((x) => x.status !== "removed");
      sorted.forEach((x, i) => { x.sortOrder = i; });
      return arr;
    });
  }

  function clearCloudinaryError() {
    setCloudinaryError(null);
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    if (dropRef.current) dropRef.current.className += " border-[#0755B8]";
  }
  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    if (dropRef.current) dropRef.current.className = dropRef.current.className.replace(" border-[#0755B8]", "");
  }
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    if (dropRef.current) dropRef.current.className = dropRef.current.className.replace(" border-[#0755B8]", "");
    handleFiles(Array.from(e.dataTransfer.files));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Product Management</h1>
          <p className="text-slate-600">Create, edit, and manage products in your catalog.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { resetForm(); setOpen(true); }} className="bg-[#0755B8] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:brightness-110 flex items-center gap-2">
            Add Product
          </button>
          <button onClick={load} className="bg-white border border-slate-300 text-[#151C2C] px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-slate-50 flex items-center gap-2">
            Refresh
          </button>
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}
      {msg && <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-green-700 text-sm">{msg}</div>}

      {cloudinaryError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800 text-sm">
          <strong>Cloudinary not configured:</strong> {cloudinaryError}
          <button onClick={clearCloudinaryError} className="ml-2 underline text-amber-600 hover:text-amber-800">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading products...</div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-2">
              <input type="text" placeholder="Search products..." className="pl-7 py-2 border border-slate-300 rounded-xl text-sm focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
            </div>
            <div className="flex gap-2">
              <select className="border border-slate-300 rounded-xl px-3 py-2 text-sm focus:border-[#0755B8] focus:outline-none">
                <option>All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <button className="bg-[#0755B8] text-white px-4 py-2 rounded-xl text-sm font-medium hover:brightness-110">Apply</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200">
                <tr>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Product</th>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">SKU</th>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Brand</th>
                  <th className="p-3 text-left text-slate-500 text-sm font-medium">Category</th>
                  <th className="p-3 text-right text-slate-500 text-sm font-medium">Price</th>
                  <th className="p-3 text-center text-slate-500 text-sm font-medium">Stock</th>
                  <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                  <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.length ? products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <div className="font-medium text-[#151C2C]">{p.title}</div>
                      <div className="text-xs text-slate-500">{p.slug}</div>
                    </td>
                    <td className="p-3 text-slate-600">{p.sku}</td>
                    <td className="p-3 text-slate-600">{p.brand}</td>
                    <td className="p-3 text-slate-600">{categories.find((c: any) => c.id === p.categoryId)?.name || "Unknown"}</td>
                    <td className="p-3 text-right font-medium">{formatINR(p.discountedPrice)}</td>
                    <td className="p-3 text-center">
                      <span className={getStockColor(p.stock)}>{p.stock}</span>
                    </td>
                    <td className="p-3 text-center">
                      <span className={getStatusColor(p.isActive)}>{p.isActive ? "Active" : "Archived"}</span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => editProduct(p)} className="p-2 text-slate-600 hover:text-[#0755B8] hover:bg-slate-100 rounded-lg" title="Edit">Edit</button>
                        <button onClick={() => toggleActive(p.id, p.isActive)} className="p-2 text-slate-600 hover:text-[#0755B8] hover:bg-slate-100 rounded-lg" title={p.isActive ? "Archive" : "Activate"}>{p.isActive ? "Archive" : "Activate"}</button>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={8} className="p-8 text-center text-slate-500">No products found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {open && (
      <div className="fixed inset-0 z-50">
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div className="fixed left-[50%] top-[50%] -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 md:p-8 max-h-[95vh] overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-[#151C2C]">{editing ? "Edit Product" : "Add Product"}</h2>
            <button onClick={() => { setOpen(false); setEditing(false); resetForm(); }} className="text-slate-500 hover:text-[#151C2C]">×</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); save(); }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#151C2C]">Product Title <span className="text-red-500">*</span></label>
                <input required value={form.title || ""} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#151C2C]">Slug <span className="text-red-500">*</span></label>
                <input required value={form.slug || ""} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="product-slug" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#151C2C]">Brand</label>
                <input value={form.brand || ""} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="Brand name" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#151C2C]">SKU <span className="text-red-500">*</span></label>
                <input required value={form.sku || ""} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="SKU-001" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Category</label>
              <select value={form.categoryId || ""} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]">
                <option value="">Select category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Subcategory</label>
              <select value={form.subcategoryId || ""} onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]">
                <option value="">None</option>
                {categories.filter((c: any) => c.parentId).map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">HSN Code</label>
              <input value={form.hsnCode || ""} onChange={(e) => setForm({ ...form, hsnCode: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="HSN code" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#151C2C]">Original Price (₹)</label>
                <input required type="number" value={form.originalPrice || ""} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#151C2C]">Discounted Price (₹)</label>
                <input required type="number" value={form.discountedPrice || ""} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-[#151C2C]">Stock Quantity <span className="text-red-500">*</span></label>
                <input required type="number" value={form.stock || ""} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="0" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Description <span className="text-red-500">*</span></label>
              <textarea required value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" rows={4} placeholder="Product description..." />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#151C2C]">Highlights (comma separated)</label>
              <input value={Array.isArray(form.highlights) ? form.highlights.join(", ") : form.highlights || ""} onChange={(e) => setForm({ ...form, highlights: e.target.value.split(",").map((s: string) => s.trim()).filter(Boolean) })} className="w-full border border-slate-300 rounded-xl px-3 py-2 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" placeholder="feature1, feature2, feature3" />
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={form.isActive === true || form.isActive === undefined} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                <label className="text-sm text-[#151C2C]">Active</label>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" checked={form.isFeatured === true} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
                <label className="text-sm text-[#151C2C]">Featured</label>
              </div>
            </div>

            {/* ==================== Product Images Section ==================== */}
            <div className="border-t border-slate-200 pt-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-[#151C2C] uppercase tracking-wider">Product Images</h3>
                <span className="text-xs text-slate-500">{activeCount()}/{MAX_IMAGES} images</span>
              </div>

              <div ref={dropRef} onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop} className={`border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center transition-colors hover:border-[#0755B8] hover:bg-slate-50 ${cloudinaryError ? "opacity-50 pointer-events-none" : ""}`}>
                <p className="text-slate-600 text-sm mb-3">Drag and drop images here, or click to browse</p>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="bg-[#0755B8] text-white px-4 py-2 rounded-xl text-sm font-medium hover:brightness-110">
                  Browse files
                </button>
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" multiple onChange={(e) => { if (e.target.files) handleFiles(e.target.files); }} className="hidden" />
                <p className="text-xs text-slate-400 mt-3">JPG, JPEG, PNG, WEBP • Max 5 MB each • Up to {MAX_IMAGES} images</p>
              </div>

              {activeCount() > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
                  {(() => {
                    const activeList = images.filter((im) => im.status !== "removed");
                    return activeList.map((im) => {
                      const isErr = im.status === "error";
                      const isUploading = im.status === "uploading";
                      const showPreview = im.preview || im.url;
                      const idx = activeList.findIndex((x) => x.id === im.id);
                      return (
                        <div key={im.id} className="relative group">
                          {showPreview && (
                            <div className="aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                              <img src={showPreview} alt={im.alt} className="w-full h-full object-cover" />
                            </div>
                          )}
                          {!showPreview && !isErr && !isUploading && (
                            <div className="aspect-square rounded-xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center">
                              <div className="text-slate-400 text-xs">Processing…</div>
                            </div>
                          )}
                          {isErr && (
                            <div className="aspect-square rounded-xl border border-red-300 bg-red-50 flex flex-col items-center justify-center">
                              <div className="text-red-500 text-xs mb-1">⚠</div>
                              <div className="text-red-600 text-xs text-center px-1">{im.error?.split(".")[0]}</div>
                            </div>
                          )}
                          {isUploading && (
                            <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center">
                              <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              <div className="mt-2 text-white text-xs font-medium">{im.progress}%</div>
                            </div>
                          )}
                          <div className="flex items-center justify-between mt-2 px-1">
                            <label className="flex items-center gap-1 cursor-pointer text-xs text-slate-600 hover:text-[#0755B8]">
                              <input type="radio" name={`primary-${editing ? form.id : "new"}`} value={im.id} checked={im.isPrimary} onChange={() => setPrimary(im.id)} />
                              {im.isPrimary && <span className="bg-[#0755B8] text-white text-[10px] px-1.5 py-0.5 rounded">Primary</span>}
                            </label>
                            <button onClick={() => removeImage(im.id)} className="text-red-500 hover:text-red-700 text-xs">Remove</button>
                          </div>
                          <div className="flex gap-1 mt-1 px-1">
                            <button onClick={() => moveImage(im.id, -1)} disabled={idx === 0} className="flex-1 px-1.5 py-0.5 border border-slate-300 rounded text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50">↑</button>
                            <button onClick={() => moveImage(im.id, 1)} disabled={idx === activeList.length - 1} className="flex-1 px-1.5 py-0.5 border border-slate-300 rounded text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-50">↓</button>
                          </div>
                          {im.isNew && im.status === "uploaded" && (
                            <button onClick={() => restoreImage(im.id)} className="absolute top-1 right-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded">Restore</button>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
              {images.filter((im) => im.status === "removed").length > 0 && (
                <div className="mt-2 text-xs text-red-600">{images.filter((im) => im.status === "removed").length} image(s) marked for removal on save.</div>
              )}
            </div>
            {/* ==================== End Product Images ==================== */}

            <div className="flex justify-end gap-2 pt-4">
              <button type="button" onClick={() => { setOpen(false); setEditing(false); resetForm(); }} className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-medium text-[#151C2C] hover:bg-slate-50">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-[#071A36] text-white rounded-xl text-sm font-medium hover:bg-[#0755B8]">Save Product</button>
            </div>
          </form>
        </div>
      </div>
      )}
    </div>
  );
}
