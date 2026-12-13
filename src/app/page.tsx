import Link from "next/link";
import { ArrowRight, ShieldCheck, Truck, RefreshCcw, Headphones } from "lucide-react";
import { listProducts, getCategories } from "@/lib/data";
import ProductCard from "@/components/ProductCard";
import Logo from "@/components/Logo";
import { Skeleton } from "@/components/Skeleton";
import ClientNewsletter from "@/components/ClientNewsletter";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [trendingRes, categoriesRes] = await Promise.all([
    listProducts({ sort: "popularity" }),
    getCategories(),
  ]);

  const trending = trendingRes?.products || [];
  const categories = categoriesRes || [];

  const featured = trending.slice(0, 8);
  const bestSellers = [...trending].sort((a: any, b: any) => (b.ratingCount || 0) - (a.ratingCount || 0)).slice(0, 4);
  const newArrivals = trending.slice(0, 4);
  const deals = trending.filter((p: any) => Number(p.originalPrice) > Number(p.discountedPrice)).slice(0, 4);
  const topCats = categories.filter((c: any) => !c.parentId).slice(0, 6);

  const sections = [
    { id: "trending", title: "Trending Now", products: featured, link: "/products?sort=popularity" },
    { id: "bestsellers", title: "Best Sellers", products: bestSellers, link: "/products?sort=popularity" },
    { id: "new-arrivals", title: "New Arrivals", products: newArrivals, link: "/products?sort=newest" },
    { id: "deals", title: "Exclusive Deals", products: deals, link: "/products?discount=true" },
  ];

  return (
    <main className="relative overflow-hidden">
      {/* Decorative 3D gradient ornaments (pure CSS, no JS) */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#0755B8]/10 rounded-full blur-[120px] animate-pulse reduce:animate-none" />
        <div className="absolute top-[-5%] right-[-5%] w-[35%] h-[35%] bg-[#FF6500]/10 rounded-full blur-[120px] animate-pulse reduce:animate-none" style={{ animationDelay: "-4s" }} />
        <div className="absolute bottom-[-10%] left-[10%] w-[30%] h-[30%] bg-[#071A36]/15 rounded-full blur-[100px]" />
      </div>

      {/* Hero */}
      <section className="relative px-4 py-10 md:px-8 lg:px-12 overflow-hidden">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 text-[10px] font-bold uppercase tracking-wider text-[#071A36] border border-slate-200 shadow-sm">
              <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 reduce:animate-none"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span></span>
              Premium Indian Marketplace
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.05] text-[#151C2C] tracking-tight">
              Everything You Love, <br />
              <span className="text-[#FF6500]">All in One Cart.</span>
            </h1>
            <p className="text-lg text-slate-600 max-w-lg leading-relaxed">
              Discover electronics, jewellery, fashion, and fragrances in a premium shopping experience built for trust, speed, and delight.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/products" className="inline-flex items-center justify-center gap-2 bg-[#071A36] text-white px-6 py-3.5 rounded-full font-semibold shadow-lg hover:bg-[#0755B8] transition hover:-translate-y-1">
                Shop Now <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/products" className="inline-flex items-center justify-center gap-2 border border-slate-300 text-[#151C2C] px-6 py-3.5 rounded-full font-semibold hover:bg-slate-50 hover:shadow-md transition">
                Explore Categories
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-6 mt-10">
              {[{ n: "5k+", l: "Products" }, { n: "Secure", l: "Checkout" }, { n: "Fast", l: "Delivery" }].map((f) => (
                <div key={f.n} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                  <div className="text-2xl font-bold text-[#071A36]">{f.n}</div>
                  <div className="text-xs text-slate-500">{f.l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 animate-pulse bg-[#071A36]/5 rounded-[3rem] blur-3xl reduce:animate-none" />
            <div className="relative mx-auto w-full max-w-xs aspect-square rounded-[2.5rem] bg-gradient-to-br from-[#0755B8]/10 to-[#FF6500]/10 border border-slate-200 p-3 shadow-2xl transform perspective-1000 rotate-y-[-8deg] hover:rotate-y-0 transition duration-500">
              <div className="grid grid-cols-2 gap-3 h-full">
                {featured.slice(0, 4).map((p: any) => (
                  <Link key={p.id} href={`/product/${p.slug}`} className="bg-white rounded-xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-lg transition group transform hover:scale-105">
                    <div className="aspect-square bg-slate-50">
                      {p.images?.[0]?.url ? (
                        <img src={p.images[0].url} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs">Image</div>
                      )}
                    </div>
                    <div className="p-2">
                      <div className="text-xs font-semibold line-clamp-2 text-[#151C2C]">{p.title}</div>
                      <div className="text-[10px] text-[#0755B8] font-bold mt-1">₹{Number(p.discountedPrice).toLocaleString("en-IN")}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories - 3D cards */}
      <section className="px-4 py-14 md:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-[#151C2C] tracking-tight">Shop by Category</h2>
              <p className="text-slate-600">Curated collections for every home</p>
            </div>
            <Link href="/products" className="text-sm font-semibold text-[#0755B8] hover:underline">View all categories</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {topCats.map((c: any) => (
              <Link key={c.id} href={`/${c.slug}`} className="group relative block bg-white rounded-2xl border border-slate-200 p-5 aspect-[1/1.2] flex flex-col items-center justify-center text-center hover:border-[#0755B8] hover:shadow-xl hover:-translate-y-2 transition transform perspective-1000 rotate-x-[-2deg] hover:rotate-x-0">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#0755B8] to-[#FF6500] text-white flex items-center justify-center text-2xl font-bold mb-3 group-hover:scale-110 transition">
                  {c.name.charAt(0)}
                </div>
                <div className="font-semibold text-sm">{c.name}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {sections.map((sec) => (
        <section key={sec.id} className="px-4 py-14 md:px-8 lg:px-12">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold text-[#151C2C] tracking-tight">{sec.title}</h2>
                <p className="text-slate-600 mt-1">Discover our curated selection</p>
              </div>
              <Link href={sec.link} className="text-sm font-semibold text-[#0755B8] hover:underline flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {sec.products.map((p: any) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      ))}

      {/* Trust */}
      <section className="px-4 py-14 md:px-8 lg:px-12 bg-[#071A36]/5 rounded-[3rem] my-12 overflow-hidden border border-slate-200/50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-[#151C2C] mb-10 text-center">Why India shops with SarvaCart</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[{ icon: ShieldCheck, t: "Secure Payments", d: "Protected checkout with encrypted transactions." }, { icon: Truck, t: "Reliable Delivery", d: "Fast, trackable delivery across India." }, { icon: RefreshCcw, t: "Easy Returns", d: "Simple return and refund process." }, { icon: Headphones, t: "Customer Support", d: "Helpful support when you need it." }].map((f, i) => (
              <div key={f.t} className="bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-sm">
                <f.icon className={`w-8 h-8 mx-auto mb-3 text-[#0755B8] animate-pulse reduce:animate-none`} />
                <h3 className="font-semibold text-[#151C2C]">{f.t}</h3>
                <p className="text-sm text-slate-600 mt-2">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ClientNewsletter />
    </main>
  );
}
