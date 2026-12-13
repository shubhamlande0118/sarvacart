"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function ResetInner() {
  const router = useRouter(); const sp = useSearchParams();
  const [form,setForm]=useState({email:sp.get('email')||'',otp:'',password:'',confirmPassword:''});
  const [err,setErr]=useState<any>(null); const [msg,setMsg]=useState<string|null>(null); const [loading,setLoading]=useState(false);
  function set(k:string,v:string){setForm(p=>({...p,[k]:v}));}
  async function submit(e:React.FormEvent){e.preventDefault(); setErr(null); setMsg(null); setLoading(true);
    const res = await fetch('/api/auth/reset-password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
    const data = await res.json(); setLoading(false);
    if(!res.ok){ setErr(data.error || 'Failed'); return; }
    setMsg('Password reset successful. You can now log in.'); setTimeout(()=>router.push('/login'), 1500);
  }
  const fe = typeof err==='object'&&err?err:null;
  return (
    <main className="container-page py-12 flex justify-center">
      <div className="w-full max-w-md bg-white rounded-3xl border p-6 md:p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Reset password</h1>
        <p className="text-slate-600 mt-1">Enter the OTP sent to your email and your new password.</p>
        {msg && <div className="mt-4 bg-green-50 text-green-700 px-4 py-2 rounded-lg text-sm">{msg}</div>}
        {typeof err==='string' && <div className="mt-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm">{err}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="text-sm font-medium">Email</label><input required type="email" value={form.email} onChange={e=>set('email',e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/></div>
          <div><label className="text-sm font-medium">OTP</label><input required value={form.otp} onChange={e=>set('otp',e.target.value.replace(/\D/g,'').slice(0,6))} className="mt-1 w-full border rounded-xl px-3 py-2 tracking-[0.3em]"/></div>
          <div><label className="text-sm font-medium">New Password</label><input required type="password" value={form.password} onChange={e=>set('password',e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/>{fe?.password && <p className="text-xs text-red-600">{fe.password}</p>}</div>
          <div><label className="text-sm font-medium">Confirm Password</label><input required type="password" value={form.confirmPassword} onChange={e=>set('confirmPassword',e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/>{fe?.confirmPassword && <p className="text-xs text-red-600">{fe.confirmPassword}</p>}</div>
          <button disabled={loading} className="w-full bg-[#0755B8] text-white py-2.5 rounded-xl font-semibold">{loading?'Resetting...':'Reset Password'}</button>
        </form>
      </div>
    </main>
  );
}
export default function ResetPasswordPage(){ return <Suspense fallback={<main className="container-page py-12">Loading...</main>}><ResetInner/></Suspense>; }
