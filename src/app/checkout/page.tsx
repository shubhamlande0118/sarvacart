"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR } from "@/lib/utils";

const emptyAddr = { fullName:'',mobile:'',alternateMobile:'',house:'',street:'',landmark:'',city:'',district:'',state:'',country:'India',pincode:'',addressType:'Home',isDefault:false };

export default function CheckoutPage() {
  const router = useRouter();
  const [user,setUser]=useState<any>(null);
  const [cart,setCart]=useState<any>(null);
  const [addresses,setAddresses]=useState<any[]>([]);
  const [razorpayConfigured, setRazorpayConfigured]=useState(false);
  const [selected,setSelected]=useState<string>('');
  const [adding,setAdding]=useState(false);
  const [addr,setAddr]=useState<any>(emptyAddr);
  const [paymentMethod,setPaymentMethod]=useState('COD');
  const [err,setErr]=useState<any>(null);
  const [loading,setLoading]=useState(true);
  const [placing,setPlacing]=useState(false);
  const [rpOrderId, setRpOrderId] = useState<string | null>(null);
  const [idem] = useState(()=>crypto.randomUUID());

  async function load(){
    const me = await fetch('/api/auth/me').then(r=>r.json());
    if(!me.user){ router.push('/login?next=/checkout'); return; }
    if(!me.user.emailVerified){ router.push(`/verify-otp?email=${encodeURIComponent(me.user.email)}`); return; }
    setUser(me.user);
    const c = await fetch('/api/cart').then(r=>r.json());
    if((c.items||[]).length===0){ router.push('/cart'); return; }
    setCart(c);
    const a = await fetch('/api/addresses').then(r=>r.json());
    setAddresses(a.addresses||[]);
    // detect razorpay config via a lightweight probe
    try {
      const probe = await fetch('/api/config');
      const pd = await probe.json();
      setRazorpayConfigured(!!pd.razorpay);
    } catch {}
    const def = (a.addresses||[]).find((x:any)=>x.isDefault) || (a.addresses||[])[0];
    if(def) setSelected(def.id); else setAdding(true);
    setLoading(false);
  }
  useEffect(()=>{ load(); },[]);

  async function saveAddress(e:React.FormEvent){ e.preventDefault(); setErr(null);
    const res = await fetch('/api/addresses',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(addr)});
    const text = await res.text();
    let d: any = null;
    try { d = text ? JSON.parse(text) : null; } catch { d = null; }
    if (!res.ok) {
      setErr(d?.error || 'Unable to save address. Please try again.');
      return;
    }
    if (!d) {
      setErr('Server returned an invalid response.');
      return;
    }
    setAddr(emptyAddr); setAdding(false); await load();
  }

  async function placeOrder(){
    setErr(null);
    if(!selected){ setErr('Please select or add a valid delivery address.'); return; }
    setPlacing(true);
    const res = await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({addressId:selected,paymentMethod,idempotencyKey:idem})});
    const d = await res.json();
    setPlacing(false);
    if(!res.ok){ setErr(typeof d.error==='string'?d.error:JSON.stringify(d.error)); return; }

    if(paymentMethod==='ONLINE' && razorpayConfigured && d.order){
      setRpOrderId(d.order.id);
      return;
    }
    window.dispatchEvent(new Event('sarva:cart'));
    router.push(`/order-success?order=${d.order.orderNumber}&id=${d.order.id}`);
  }

  async function confirmOnlinePayment(){
    if(!rpOrderId) return;
    setPlacing(true);
    const res = await fetch('/api/payments/razorpay/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:rpOrderId,amount:cart.summary.total})});
    const d = await res.json();
    setPlacing(false);
    if(!d.ok){ setErr(d.error||'Razorpay order creation failed'); return; }
    // Open Razorpay Checkout (loads the official Razorpay script)
    const scriptId = 'razorpay-checkout';
    if(!document.getElementById(scriptId)){
      const s = document.createElement('script');
      s.id = scriptId;
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      document.body.appendChild(s);
      s.onload = () => handleRazorpayCheckout(d);
    } else {
      handleRazorpayCheckout(d);
    }
  }

  function handleRazorpayCheckout(d: any){
    const options: any = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
      amount: d.amount,
      currency: d.currency || 'INR',
      name: 'SarvaCart',
      order_id: d.razorpayOrderId,
      description: `Order ${d.orderNumber || ''}`,
      prefill: { email: user?.email, contact: user?.mobile },
      theme: { color: '#0755B8' },
      handler: (response: any) => {
        // Payment captured client-side; verify via webhook/server. Mark order and redirect.
        window.dispatchEvent(new Event('sarva:cart'));
        router.push(`/order-success?order=razorpay-${response.razorpay_order_id}&payment=${response.razorpay_payment_id}&id=${rpOrderId}`);
      },
      modal: { ondismiss: () => setErr('Payment was cancelled. Order remains pending.') },
    };
    const rzp = (window as any).Razorpay;
    if(rzp) new rzp(options).open();
    else setErr('Razorpay checkout failed to load.');
  }

  if(loading) return <main className="container-page py-10">Loading checkout...</main>;
  const fe = typeof err==='object'&&err?err:null;
  const onlineDisabled = !razorpayConfigured;

  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">Checkout</h1>
      {typeof err==='string' && <div className="mb-4 bg-red-50 text-red-700 px-4 py-2 rounded-lg">{err}</div>}
      {onlineDisabled && <div className="mb-4 bg-amber-50 text-amber-800 px-4 py-2 rounded-lg text-sm">Online payments are not configured (RAZORPAY_KEY_ID/SECRET missing). Cash on Delivery is available.</div>}
      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border p-5">
            <h2 className="font-semibold text-lg mb-3">1. Delivery Address</h2>
            <div className="space-y-3">
              {addresses.map(a=> (
                <label key={a.id} className={`block border rounded-xl p-3 cursor-pointer ${selected===a.id?'border-[#0755B8] bg-blue-50':'border-slate-200'}`}>
                  <input type="radio" name="addr" checked={selected===a.id} onChange={()=>setSelected(a.id)} className="mr-2"/>
                  <span className="font-medium">{a.fullName}</span> <span className="text-xs bg-slate-100 px-2 py-0.5 rounded ml-2">{a.addressType}</span>
                  <div className="text-sm text-slate-600 mt-1 ml-5">{a.house}, {a.street}{a.landmark?`, ${a.landmark}`:''}, {a.city}, {a.district}, {a.state} - {a.pincode}, {a.country}</div>
                  <div className="text-sm text-slate-600 ml-5">Mobile: {a.mobile}</div>
                </label>
              ))}
            </div>
            <button onClick={()=>setAdding(!adding)} className="mt-3 text-[#0755B8] font-medium">{adding?'Cancel':'+ Add new address'}</button>
            {adding && (
              <form onSubmit={saveAddress} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {([['fullName','Full Name'],['mobile','Mobile (10-digit)'],['alternateMobile','Alternate Mobile (optional)'],['house','House / Flat / Building No.'],['street','Street / Road / Area'],['landmark','Landmark'],['city','Village / Town / City'],['district','District'],['state','State'],['pincode','PIN Code']] as const).map(([k,l])=> (
                  <div key={k} className={k==='street'||k==='fullName'?'sm:col-span-2':''}><label className="font-medium">{l}</label><input value={addr[k]||''} onChange={e=>setAddr((p:any)=>({...p,[k]:e.target.value}))} className="mt-1 w-full border rounded-lg px-3 py-2"/>{fe?.[k] && <p className="text-xs text-red-600 mt-1">{String(fe[k])}</p>}</div>
                ))}
                <div><label className="font-medium">Country</label><input value={addr.country} onChange={e=>setAddr((p:any)=>({...p,country:e.target.value}))} className="mt-1 w-full border rounded-lg px-3 py-2"/></div>
                <div><label className="font-medium">Address Type</label><select value={addr.addressType} onChange={e=>setAddr((p:any)=>({...p,addressType:e.target.value}))} className="mt-1 w-full border rounded-lg px-3 py-2"><option>Home</option><option>Work</option><option>Other</option></select></div>
                <button className="sm:col-span-2 bg-[#0755B8] text-white py-2.5 rounded-xl font-semibold">Save Address</button>
              </form>
            )}
          </section>

          <section className="bg-white rounded-2xl border p-5">
            <h2 className="font-semibold text-lg mb-3">2. Order Items</h2>
            <div className="space-y-2 text-sm">{cart.items.map((i:any)=>(<div key={i.id} className="flex justify-between"><span>{i.title} × {i.quantity}</span><span>{formatINR(i.discountedPrice*i.quantity)}</span></div>))}</div>
          </section>

          <section className="bg-white rounded-2xl border p-5">
            <h2 className="font-semibold text-lg mb-3">3. Payment Method</h2>
            <label className={`block border rounded-xl p-3 mb-2 cursor-pointer ${paymentMethod==='COD'?'border-[#0755B8] bg-blue-50':''}`}>
              <input type="radio" checked={paymentMethod==='COD'} onChange={()=>setPaymentMethod('COD')} className="mr-2"/> Cash on Delivery (COD)
            </label>
            <label className={`block border rounded-xl p-3 cursor-pointer ${paymentMethod==='ONLINE'?'border-[#0755B8] bg-blue-50':''} ${onlineDisabled?'opacity-50 pointer-events-none':''}`}>
              <input type="radio" checked={paymentMethod==='ONLINE'} onChange={()=>setPaymentMethod('ONLINE')} disabled={onlineDisabled} className="mr-2"/>
              UPI / Online Payment <span className="text-xs text-slate-500">(Razorpay)</span>
            </label>
          </section>
        </div>

        <div className="bg-white rounded-2xl border p-5 h-fit">
          <h2 className="font-semibold text-lg mb-4">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(cart.summary.subtotal)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span className="text-green-700">- {formatINR(cart.summary.discountAmount)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>{cart.summary.shippingFee===0?'FREE':formatINR(cart.summary.shippingFee)}</span></div>
            <div className="flex justify-between"><span>Tax (GST)</span><span>{formatINR(cart.summary.taxAmount||0)}</span></div>
            <hr/><div className="flex justify-between font-bold text-base"><span>Total</span><span>{formatINR(cart.summary.total)}</span></div>
          </div>
          <button onClick={paymentMethod==='ONLINE'?confirmOnlinePayment:placeOrder} disabled={placing} className="mt-5 w-full bg-[#FF6500] text-white py-3 rounded-xl font-semibold hover:brightness-110 disabled:opacity-50">
            {placing?'Processing...':(paymentMethod==='ONLINE'?'Pay Online':'Place Order')}
          </button>
          <p className="text-xs text-slate-500 mt-3">Prices, stock and totals are validated on the server. COD does not require Razorpay.</p>
        </div>
      </div>
    </main>
  );
}
