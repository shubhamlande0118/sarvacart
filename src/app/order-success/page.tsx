import Link from "next/link";

export default async function OrderSuccessPage({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const order = sp.order; const id = sp.id;
  return (
    <main className="container-page py-16 flex justify-center">
      <div className="bg-white rounded-3xl border p-8 text-center max-w-lg">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-3xl">✓</div>
        <h1 className="text-2xl font-bold">Order Placed Successfully!</h1>
        <p className="text-slate-600 mt-2">Thank you for shopping with SarvaCart.</p>
        {order && <p className="mt-3">Order Number: <span className="font-semibold text-[#0755B8]">{order}</span></p>}
        <p className="text-sm text-slate-500 mt-2">A confirmation notification has been recorded in your account.</p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          {id ? <Link href={`/orders/${id}`} className="bg-[#0755B8] text-white px-5 py-2.5 rounded-xl font-semibold">Track Order</Link> : <Link href="/orders" className="bg-[#0755B8] text-white px-5 py-2.5 rounded-xl font-semibold">My Orders</Link>}
          <Link href="/products" className="border border-slate-300 px-5 py-2.5 rounded-xl font-semibold">Continue Shopping</Link>
        </div>
      </div>
    </main>
  );
}
