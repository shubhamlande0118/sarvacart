"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function LoginInner() {
  const router = useRouter(); const sp = useSearchParams();
  const next = sp.get('next') || '/';
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [err,setErr]=useState<string|null>(null); const [loading,setLoading]=useState(false);
  async function submit(e:React.FormEvent){e.preventDefault(); setErr(null); setLoading(true);
    const res = await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
    const data = await res.json(); setLoading(false);
    if(!res.ok){setErr(data.error||'Login failed'); return;}
    window.dispatchEvent(new Event('sarva:auth'));
    if(!data.emailVerified){ router.push(`/verify-otp?email=${encodeURIComponent(email)}`); return; }
    router.push(data.role==='admin' && next==='/' ? '/admin' : next);
  }
  return (
    <main className="container-page py-12 flex justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl border p-6 md:p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Welcome back</h1>
        <p className="text-slate-600 mt-1">Login to your SarvaCart account</p>
        {err && <div className="mt-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm">{err}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="text-sm font-medium">Email</label><input required type="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2 outline-none focus:border-[#0755B8]" /></div>
          <div><label className="text-sm font-medium">Password</label><input required type="password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2 outline-none focus:border-[#0755B8]" /></div>
          <div className="text-right text-sm"><Link href="/forgot-password" className="text-[#0755B8]">Forgot password?</Link></div>
          <button disabled={loading} className="w-full bg-[#0755B8] text-white py-2.5 rounded-xl font-semibold hover:brightness-110 disabled:opacity-50">{loading?'Logging in...':'Login'}</button>
        </form>
        <p className="mt-4 text-sm text-slate-600">New to SarvaCart? <Link href="/register" className="text-[#0755B8] font-medium">Create an account</Link></p>
      </div>
    </main>
  );
}
export default function LoginPage(){ return <Suspense fallback={<main className="container-page py-12">Loading...</main>}><LoginInner/></Suspense>; }
