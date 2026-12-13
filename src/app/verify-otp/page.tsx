"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function VerifyInner() {
  const router = useRouter(); const sp = useSearchParams();
  const email = sp.get('email') || '';
  const warn = sp.get('warn');
  const [otp,setOtp]=useState(""); const [msg,setMsg]=useState<string|null>(warn); const [err,setErr]=useState<string|null>(null); const [loading,setLoading]=useState(false); const [cooldown,setCooldown]=useState(0);
  useEffect(()=>{ if(cooldown<=0) return; const t=setTimeout(()=>setCooldown(c=>c-1),1000); return ()=>clearTimeout(t); },[cooldown]);
  async function submit(e:React.FormEvent){e.preventDefault(); setErr(null); setMsg(null); setLoading(true);
    const res = await fetch('/api/auth/verify-otp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,otp})});
    const data = await res.json(); setLoading(false);
    if(!res.ok){ setErr(data.error||'Verification failed'); return; }
    window.dispatchEvent(new Event('sarva:auth'));
    router.push('/');
  }
  async function resend(){ setErr(null); setMsg(null);
    const res = await fetch('/api/auth/resend-otp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
    const data = await res.json();
    if(!res.ok){ setErr(data.error||'Could not resend'); return; }
    setMsg('OTP sent to your email.'); setCooldown(60);
  }
  return (
    <main className="container-page py-12 flex justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl border p-6 md:p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Verify your email</h1>
        <p className="text-slate-600 mt-1">Enter the 6-digit OTP sent to <strong>{email}</strong>. It expires in 5 minutes.</p>
        {msg && <div className="mt-4 bg-amber-50 text-amber-800 px-4 py-2 rounded-lg text-sm">{msg}</div>}
        {err && <div className="mt-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm">{err}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="text-sm font-medium">OTP</label><input required value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="6-digit OTP" className="mt-1 w-full border rounded-xl px-3 py-2 tracking-[0.4em] text-center text-lg" /></div>
          <button disabled={loading} className="w-full bg-[#0755B8] text-white py-2.5 rounded-xl font-semibold hover:brightness-110 disabled:opacity-50">{loading?'Verifying...':'Verify & Continue'}</button>
        </form>
        <button onClick={resend} disabled={cooldown>0} className="mt-4 text-sm text-[#0755B8] disabled:text-slate-400">{cooldown>0?`Resend OTP in ${cooldown}s`:'Resend OTP'}</button>
      </div>
    </main>
  );
}
export default function VerifyOtpPage(){ return <Suspense fallback={<main className="container-page py-12">Loading...</main>}><VerifyInner/></Suspense>; }
