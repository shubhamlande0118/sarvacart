"use client";
import { useEffect, useState } from "react";

interface Review {
  id: string;
  userId: string;
  productId: string;
  orderId: string | null;
  rating: number;
  comment: string | null;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=reviews", { cache: "no-store" });
      const data = await res.json();
      setReviews(data.reviews || []);
    } catch (e) {
      setErr("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function toggleApproved(id: string, isApproved: boolean) {
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_review", reviewId: id, isApproved: !isApproved }),
      });
      if (!res.ok) throw new Error("Failed to update review");
      load();
    } catch (e: any) {
      setErr(e.message || "Failed to update review");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Review Management</h1>
          <p className="text-slate-600">Approve and moderate customer product reviews.</p>
        </div>
        <div className="flex gap-2">
          <input type="text" placeholder="Search reviews..." className="pl-10 py-2 border border-slate-300 rounded-xl text-sm focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading reviews...</div>
      ) : reviews.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Product</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Rating</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Review</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Verified</th>
                <th className="p-3 text-center text-slate-500 text-sm font-medium">Status</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reviews.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3">
                    <div className="font-medium text-[#151C2C]">Product {r.productId}</div>
                    <div className="text-xs text-slate-500">Order {r.orderId || "-"}</div>
                  </td>
                  <td className="p-3 text-center">
                    <div className="text-[#F59E0B] font-bold text-sm">{r.rating}/5</div>
                  </td>
                  <td className="p-3 text-slate-600 truncate max-w-[200px]">{r.comment || "No comment"}</td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.isVerifiedPurchase ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                      {r.isVerifiedPurchase ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${r.isApproved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`} onClick={() => toggleApproved(r.id, r.isApproved)}>
                      {r.isApproved ? 'Approved' : 'Pending'}
                    </span>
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
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No reviews found.</div>
      )}
    </div>
  );
}