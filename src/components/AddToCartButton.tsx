"use client";
import { useState } from "react";
import { ShoppingCart } from "lucide-react";

export default function AddToCartButton({ productId, disabled }: { productId: string; disabled?: boolean }) {
  const [loading, setLoading] = useState(false);
  async function add() {
    setLoading(true);
    try {
      const res = await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId, quantity: 1 }) });
      if (res.status === 401) { window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname); return; }
      const data = await res.json();
      if (!res.ok) { alert(data.error || 'Failed to add'); return; }
      window.dispatchEvent(new Event('sarva:cart'));
      alert('Added to cart');
    } finally { setLoading(false); }
  }
  return (
    <button onClick={add} disabled={disabled || loading} className="inline-flex items-center justify-center gap-2 bg-[#0755B8] disabled:opacity-50 text-white px-6 py-3 rounded-xl font-semibold hover:brightness-110">
      <ShoppingCart className="w-5 h-5"/> {loading ? 'Adding...' : disabled ? 'Out of Stock' : 'Add to Cart'}
    </button>
  );
}
