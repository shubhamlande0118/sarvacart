"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AccountPage() {
  const router = useRouter();
  const [user,setUser]=useState<any>(null); const [loading,setLoading]=useState(true);
  useEffect(()=>{ (async()=>{ const me=await fetch('/api/auth/me').then(r=>r.json()); if(!me.user){ router.push('/login?next=/account'); return; } setUser(me.user); setLoading(false); })(); },[router]);
  async function logout(){ await fetch('/api/auth/logout',{method:'POST'}); window.dispatchEvent(new Event('sarva:auth')); router.push('/'); }
  if(loading) return <main className="container-page py-10">Loading account...</main>;
      const links = [
    ['Profile & Dashboard','/account','View your account overview'],
    ['Manage Addresses','/account/addresses','Add, edit, and set default addresses'],
    ['Notifications','/account/notifications','View account notifications'],
    ['My Orders','/orders','Track, cancel, or return orders'],
    ['Order Tracking','/order-tracking','Check delivery status'],
    ['Return Requests','/returns','Request or track returns'],
    ['Refunds','/refunds','View refund status'],
    ['Wishlist','/wishlist','Your saved products'],
  ];
  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-2">My Account</h1>
      <p className="text-slate-600 mb-6">Welcome, {user.fullName}</p>
      <div className="grid md:grid-cols-3 gap-6">
        <section className="bg-white rounded-2xl border p-5">
          <h2 className="font-semibold mb-3">Profile Details</h2>
          <div className="text-sm space-y-2"><p><span className="text-slate-500">Name:</span> {user.fullName}</p><p><span className="text-slate-500">Email:</span> {user.email} {user.emailVerified ? <span className="text-green-700">(Verified)</span> : <span className="text-amber-700">(Not verified)</span>}</p><p><span className="text-slate-500">Mobile:</span> {user.mobile}</p><p><span className="text-slate-500">Role:</span> {user.role}</p></div>
          <div className="mt-4 space-y-2 text-sm"><Link href="/forgot-password" className="text-[#0755B8] block">Change / Reset Password</Link>{user.role==='admin' && <Link href="/admin" className="text-[#FF6500] block font-medium">Open Admin Dashboard</Link>}<button onClick={logout} className="text-red-600">Logout</button></div>
        </section>
        <section className="md:col-span-2 grid sm:grid-cols-2 gap-4">
          {links.map(([t,href,d])=> <Link key={href} href={href} className="bg-white rounded-2xl border p-5 hover:shadow-md transition"><h3 className="font-semibold">{t}</h3><p className="text-sm text-slate-600 mt-1">{d}</p></Link>)}
        </section>
      </div>
    </main>
  );
}
