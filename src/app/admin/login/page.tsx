"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) { setErr(data.error || "Invalid admin credentials"); return; }
    router.push("/admin");
  }

  return (
    <main className="flex-1 bg-[#F7F8FC] min-h-screen flex items-center justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-8 md:p-12 shadow-xl">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-[#FF6500] font-bold text-xs tracking-wider uppercase">SarvaCart</span>
          <span className="text-[#151C2C] font-bold text-xs tracking-wider uppercase">Admin</span>
        </div>
        <h1 className="text-2xl font-bold text-[#151C2C] mb-2">Admin Login</h1>
        <p className="text-slate-600 mb-8">Sign in to manage your SarvaCart store</p>
        {err && <div className="mb-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm">{err}</div>}
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-[#151C2C]">Email Address</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-[#151C2C]">Password</label>
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-[#151C2C] focus:border-[#0755B8] focus:outline-none focus:ring-1 focus:ring-[#0755B8]" />
          </div>
          <button disabled={loading} className="w-full bg-[#071A36] text-white py-3 rounded-xl font-semibold hover:bg-[#0755B8] transition disabled:opacity-60">{loading ? "Signing in..." : "Sign In"}</button>
        </form>
        <p className="mt-8 text-center text-sm text-slate-500">
          Admin accounts are created through a secure bootstrap process. Not a customer portal.
        </p>
        <p className="mt-2 text-center text-sm text-slate-500">
          Return to <Link href="/" className="text-[#0755B8] font-medium hover:underline">storefront</Link>
        </p>
      </div>
    </main>
  );
}
