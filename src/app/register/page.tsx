"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [form,setForm]=useState({fullName:'',email:'',mobile:'',password:'',confirmPassword:'',acceptTerms:false});
  const [err,setErr]=useState<any>(null); const [loading,setLoading]=useState(false);
  function set(k:string,v:any){setForm(p=>({...p,[k]:v}));}
  async function submit(e:React.FormEvent){e.preventDefault(); setErr(null); setLoading(true);
    const res = await fetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
    const data = await res.json(); setLoading(false);
    if(!res.ok){ setErr(data.error || 'Registration failed'); return; }
    router.push(`/verify-otp?email=${encodeURIComponent(form.email)}${data.warning?`&warn=${encodeURIComponent(data.warning)}`:''}`);
  }
  const fe = typeof err === 'object' && err ? err : null;
  return (
    <main className="container-page py-12 flex justify-center">
      <div className="w-full max-w-lg bg-white rounded-3xl border p-6 md:p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <p className="text-slate-600 mt-1">Join SarvaCart for a premium shopping experience</p>
        {typeof err === 'string' && <div className="mt-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg text-sm">{err}</div>}
        <form onSubmit={submit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2"><label className="text-sm font-medium">Full Name</label><input required value={form.fullName} onChange={e=>set('fullName',e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/>{fe?.fullName && <p className="text-xs text-red-600 mt-1">{fe.fullName}</p>}</div>
          <div><label className="text-sm font-medium">Email Address</label><input required type="email" value={form.email} onChange={e=>set('email',e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/>{fe?.email && <p className="text-xs text-red-600 mt-1">{fe.email}</p>}</div>
          <div><label className="text-sm font-medium">Mobile Number</label><input required value={form.mobile} onChange={e=>set('mobile',e.target.value)} placeholder="10-digit mobile" className="mt-1 w-full border rounded-xl px-3 py-2"/>{fe?.mobile && <p className="text-xs text-red-600 mt-1">{fe.mobile}</p>}</div>
          <div><label className="text-sm font-medium">Password</label><input required type="password" value={form.password} onChange={e=>set('password',e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/>{fe?.password && <p className="text-xs text-red-600 mt-1">{fe.password}</p>}</div>
          <div><label className="text-sm font-medium">Confirm Password</label><input required type="password" value={form.confirmPassword} onChange={e=>set('confirmPassword',e.target.value)} className="mt-1 w-full border rounded-xl px-3 py-2"/>{fe?.confirmPassword && <p className="text-xs text-red-600 mt-1">{fe.confirmPassword}</p>}</div>
          <label className="sm:col-span-2 flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" checked={form.acceptTerms} onChange={e=>set('acceptTerms',e.target.checked)} className="mt-1"/> <span>I accept the <Link href="/terms" className="text-[#0755B8]">Terms and Conditions</Link> and <Link href="/privacy-policy" className="text-[#0755B8]">Privacy Policy</Link>.</span></label>
          {fe?.acceptTerms && <p className="sm:col-span-2 text-xs text-red-600 -mt-2">{fe.acceptTerms}</p>}
          <button disabled={loading} className="sm:col-span-2 w-full bg-[#0755B8] text-white py-2.5 rounded-xl font-semibold hover:brightness-110 disabled:opacity-50">{loading?'Creating account...':'Create Account & Send OTP'}</button>
        </form>
        <p className="mt-4 text-sm text-slate-600">Already have an account? <Link href="/login" className="text-[#0755B8] font-medium">Login</Link></p>
      </div>
    </main>
  );
}
