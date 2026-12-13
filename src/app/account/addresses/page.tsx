"use client";
import { useEffect, useState } from "react";

const empty = { fullName:'',mobile:'',alternateMobile:'',house:'',street:'',landmark:'',city:'',district:'',state:'',country:'India',pincode:'',addressType:'Home',isDefault:false };

export default function ManageAddressesPage() {
  const [addresses,setAddresses]=useState<any[]>([]); const [form,setForm]=useState<any>(empty); const [editing,setEditing]=useState<string|null>(null); const [err,setErr]=useState<any>(null); const [msg,setMsg]=useState<string|null>(null); const [loading,setLoading]=useState(true);
  async function load(){ const res=await fetch('/api/addresses'); if(res.status===401){ window.location.href='/login?next=/account/addresses'; return; } const d=await res.json(); setAddresses(d.addresses||[]); setLoading(false); }
  useEffect(()=>{ load(); },[]);
  function set(k:string,v:any){ setForm((p:any)=>({...p,[k]:v})); }
  async function submit(e:React.FormEvent){ e.preventDefault(); setErr(null); setMsg(null);
    const url = editing ? `/api/addresses/${editing}` : '/api/addresses';
    const method = editing ? 'PUT' : 'POST';
    const res = await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(form)});
    const d = await res.json();
    if(!res.ok){ setErr(d.error||'Failed'); return; }
    setMsg(editing?'Address updated':'Address added'); setForm(empty); setEditing(null); load();
  }
  async function del(id:string){ if(!confirm('Delete this address?')) return; await fetch(`/api/addresses/${id}`,{method:'DELETE'}); load(); }
  function edit(a:any){ setEditing(a.id); setForm({fullName:a.fullName,mobile:a.mobile,alternateMobile:a.alternateMobile||'',house:a.house,street:a.street,landmark:a.landmark||'',city:a.city,district:a.district,state:a.state,country:a.country,pincode:a.pincode,addressType:a.addressType,isDefault:a.isDefault}); window.scrollTo({top:0,behavior:'smooth'}); }
  const fe = typeof err==='object'&&err?err:null;
  if(loading) return <main className="container-page py-10">Loading addresses...</main>;
  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">Manage Addresses</h1>
      {msg && <div className="mb-4 bg-green-50 text-green-700 px-4 py-2 rounded-lg">{msg}</div>}
      {typeof err==='string' && <div className="mb-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg">{err}</div>}
      <div className="grid lg:grid-cols-[420px_1fr] gap-6">
        <form onSubmit={submit} className="bg-white rounded-2xl border p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm h-fit">
          <h2 className="sm:col-span-2 font-semibold text-lg">{editing?'Edit Address':'Add New Address'}</h2>
          {([['fullName','Full Name'],['mobile','Mobile (10-digit)'],['alternateMobile','Alternate Mobile (optional)'],['house','House / Flat / Building No.'],['street','Street / Road / Area'],['landmark','Landmark'],['city','Village / Town / City'],['district','District'],['state','State'],['pincode','PIN Code']] as const).map(([k,l])=> (
            <div key={k} className={k==='street'||k==='fullName'?'sm:col-span-2':''}><label className="font-medium">{l}</label><input value={form[k]||''} onChange={e=>set(k,e.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2"/>{fe?.[k] && <p className="text-xs text-red-600 mt-1">{String(fe[k])}</p>}</div>
          ))}
          <div><label className="font-medium">Country</label><input value={form.country} onChange={e=>set('country',e.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2"/>{fe?.country && <p className="text-xs text-red-600">{String(fe.country)}</p>}</div>
          <div><label className="font-medium">Address Type</label><select value={form.addressType} onChange={e=>set('addressType',e.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2"><option>Home</option><option>Work</option><option>Other</option></select></div>
          <label className="sm:col-span-2 flex items-center gap-2"><input type="checkbox" checked={!!form.isDefault} onChange={e=>set('isDefault',e.target.checked)}/> Set as default delivery address</label>
          <div className="sm:col-span-2 flex gap-2"><button className="bg-[#0755B8] text-white px-5 py-2.5 rounded-xl font-semibold">{editing?'Update Address':'Save Address'}</button>{editing && <button type="button" onClick={()=>{setEditing(null);setForm(empty);}} className="border px-5 py-2.5 rounded-xl">Cancel</button>}</div>
        </form>
        <div className="space-y-3">
          {addresses.length===0 ? <div className="bg-white rounded-2xl border p-8 text-center text-slate-600">No saved addresses yet.</div> : addresses.map(a=> (
            <div key={a.id} className="bg-white rounded-2xl border p-4">
              <div className="flex items-center justify-between mb-1"><div className="font-semibold">{a.fullName} <span className="text-xs bg-slate-100 px-2 py-0.5 rounded ml-2">{a.addressType}</span> {a.isDefault && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded ml-1">Default</span>}</div></div>
              <div className="text-sm text-slate-600">{a.house}, {a.street}{a.landmark?`, ${a.landmark}`:''}, {a.city}, {a.district}, {a.state} - {a.pincode}, {a.country}</div>
              <div className="text-sm text-slate-600">Mobile: {a.mobile}{a.alternateMobile?` • Alt: ${a.alternateMobile}`:''}</div>
              <div className="mt-3 flex gap-2 text-sm"><button onClick={()=>edit(a)} className="border px-3 py-1.5 rounded-lg">Edit</button><button onClick={()=>del(a.id)} className="border border-red-300 text-red-700 px-3 py-1.5 rounded-lg">Delete</button></div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
