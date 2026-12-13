"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingCart, Heart, User, Menu, X } from "lucide-react";
import Logo from "@/components/Logo";

export default function Navbar() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [cartCount, setCartCount] = useState(0);
  const [open, setOpen] = useState(false);

  async function refresh() {
    try {
      const me = await fetch("/api/auth/me").then((r) => r.json());
      setUser(me.user);
      if (me.user) {
        const cart = await fetch("/api/cart").then((r) => r.json());
        setCartCount((cart.items || []).reduce((s: number, i: any) => s + i.quantity, 0));
      } else setCartCount(0);
    } catch {}
  }
  useEffect(() => {
    refresh();
    const h = () => refresh();
    window.addEventListener("sarva:auth", h);
    window.addEventListener("sarva:cart", h);
    return () => {
      window.removeEventListener("sarva:auth", h);
      window.removeEventListener("sarva:cart", h);
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (q.trim().length < 2) { setSuggestions([]); return; }
      const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => ({ suggestions: [] }));
      setSuggestions(res.suggestions || []);
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim()) { setSuggestions([]); router.push(`/search?q=${encodeURIComponent(q.trim())}`); }
  }
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("sarva:auth"));
    router.push("/");
  }

  const cats = [["Electronics", "/electronics"], ["Jewellery", "/jewellery"], ["Men's Wear", "/mens-fashion"], ["Ladies' Wear", "/womens-fashion"], ["Perfumes", "/perfumes-fragrances"]];

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-[#071A36] text-white text-xs sm:text-sm">
        <div className="container-page flex items-center justify-between py-2">
          <p>Special Offers: Free shipping on orders above ₹999</p>
          <p className="hidden sm:block">Secure Shopping • Easy Returns • Reliable Delivery</p>
        </div>
      </div>
      <div className="bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="container-page flex items-center gap-3 py-3">
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-label="menu">{open ? <X /> : <Menu />}</button>
          <Link href="/" className="flex items-center shrink-0" onClick={() => setOpen(false)}>
            <Logo width={150} height={36} className="h-9 w-auto block" priority />
          </Link>
          <form onSubmit={onSearch} className="relative flex-1 hidden md:block">
            <div className="flex items-center border border-slate-300 rounded-full px-4 py-2 bg-white focus-within:border-[#0755B8] focus-within:ring-1 focus-within:ring-[#0755B8]">
              <Search className="w-4 h-4 text-slate-500 mr-2" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for products, brands and more" className="w-full bg-transparent outline-none text-sm" />
            </div>
            {suggestions.length > 0 && (
              <div className="absolute mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-20">
                {suggestions.map((s) => (
                  <button key={s.id} type="button" onClick={() => { setSuggestions([]); setQ(""); router.push(`/product/${s.slug}`); }} className="w-full text-left px-4 py-2 hover:bg-slate-50 text-sm">
                    <span className="font-medium">{s.title}</span> <span className="text-slate-500">• {s.brand}</span>
                  </button>
                ))}
              </div>
            )}
          </form>
          <nav className="flex items-center gap-3 sm:gap-4 ml-auto">
            <Link href="/wishlist" className="flex items-center gap-1 text-sm hover:text-[#0755B8]"><Heart className="w-5 h-5" /><span className="hidden lg:inline">Wishlist</span></Link>
            <Link href="/cart" className="relative flex items-center gap-1 text-sm hover:text-[#0755B8]"><ShoppingCart className="w-5 h-5" /><span className="hidden lg:inline">Cart</span>{cartCount > 0 && <span className="absolute -top-2 -right-2 bg-[#FF6500] text-white text-[10px] rounded-full px-1.5 py-0.5">{cartCount}</span>}</Link>
            {user ? (
              <div className="flex items-center gap-2 text-sm">
                <Link href={user.role === "admin" ? "/admin" : "/account"} className="flex items-center gap-1 hover:text-[#0755B8]"><User className="w-5 h-5" /><span className="hidden lg:inline max-w-[120px] truncate">{user.fullName.split(" ")[0]}</span></Link>
                <button onClick={logout} className="hidden sm:inline text-slate-500 hover:text-red-600">Logout</button>
              </div>
            ) : (
              <Link href="/login" className="flex items-center gap-1 text-sm font-medium text-white bg-[#0755B8] px-3 py-1.5 rounded-full hover:brightness-110"><User className="w-4 h-4" /> Login</Link>
            )}
          </nav>
        </div>
        <div className="container-page hidden md:flex items-center gap-6 pb-2 text-sm font-medium text-slate-700">
          <Link href="/products" className="hover:text-[#0755B8]">All Products</Link>
          {cats.map(([n, p]) => <Link key={p} href={p} className="hover:text-[#0755B8]">{n}</Link>)}
          {user?.role === "admin" && <Link href="/admin" className="text-[#FF6500]">Admin</Link>}
        </div>
        {open && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-3">
            <form onSubmit={onSearch} className="flex items-center border border-slate-300 rounded-full px-3 py-2"><Search className="w-4 h-4 mr-2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="w-full outline-none text-sm" /></form>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Link href="/products" onClick={() => setOpen(false)}>All Products</Link>
              {cats.map(([n, p]) => <Link key={p} href={p} onClick={() => setOpen(false)}>{n}</Link>)}
              <Link href="/orders" onClick={() => setOpen(false)}>My Orders</Link>
              {user && <button onClick={() => { setOpen(false); logout(); }} className="text-left text-red-600">Logout</button>}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
