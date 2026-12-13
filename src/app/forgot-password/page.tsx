"use client";
import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email,setEmail]=useState(""); const [msg,setMsg]=useState<string|null>(null); const [err,setErr]=useState<string|null>(null); const [loading,setLoading]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault(); setErr(null); setMsg(null); setLoading(true);
    const res = await fetch('/api/auth/forgot-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
    const data = await res.json(); setLoading(false);
    if(!res.ok){setErr(data.error||'Failed'); return;} setMsg(data.message||'If the account exists, a reset OTP has been sent.');
  }
  return (
    <main className="container-page py-12 flex justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl border p-6 md:p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Forgot password</h1>
        <p className="text-slate-600 mt-1">We&apos;ll send a reset OTP to your email.</p>
        {msg && <div className="mt-4 bg-green-50 text-green-700 px-4 py-2 rounded-lg text-sm">{msg} <Link href={`/reset-password?email=${encodeURIComponent(email)}`} className="underline font-medium">Reset now</Link></div>}
        {err && <div className="mt-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm">{err}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="text-sm font-medium">Email</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/></div>
          <button disabled={loading} className="w-full bg-[#0755B8] text-white py-2.5 rounded-xl font-semibold">{loading?'Sending...':'Send Reset OTP'}</button>
        </form>
        <p className="mt-4 text-sm"><Link href="/login" className="text-[#0755B8]">Back to login</Link></p>
      </div>
    </main>
  );
}
