"use client";

export default function ClientNewsletter() {
  return (
    <section className="px-4 py-14 md:px-8 lg:px-12">
      <div className="max-w-3xl mx-auto bg-gradient-to-r from-[#071A36] to-[#0755B8] rounded-[2rem] p-8 md:p-12 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#FF6500]/20 rounded-full blur-3xl" />
        <h3 className="text-2xl font-bold mb-2">Subscribe to our newsletter</h3>
        <p className="text-slate-200 mb-6">Get exclusive deals, new arrivals, and seasonal offers.</p>
        <form className="flex flex-col sm:flex-row gap-3" action="/api/newsletter" method="POST">
          <input type="email" name="email" placeholder="Enter your email" className="flex-1 px-4 py-3 rounded-full text-[#151C2C] outline-none" required />
          <button type="submit" className="bg-[#FF6500] text-white px-6 py-3 rounded-full font-semibold hover:bg-orange-600 transition whitespace-nowrap">Subscribe</button>
        </form>
      </div>
    </section>
  );
}
