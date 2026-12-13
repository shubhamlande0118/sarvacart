import Link from "next/link";
import Image from "next/image";
import Logo from "@/components/Logo";

export default function Footer() {
  return (
    <footer className="bg-[#071A36] text-slate-200 mt-auto">
      <div className="container-page py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-1 mb-3">
            <Logo width={150} height={38} className="block" />
          </div>
          <p className="text-slate-400">Everything you love, all in one cart. Premium, trustworthy shopping for modern India.</p>
          <p className="mt-3 text-slate-400">Powered by Shiv Udyog Samuh</p>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Shop</h4>
          <ul className="space-y-2 text-slate-400">
            <li><Link href="/electronics" className="hover:text-white">Electronics</Link></li>
            <li><Link href="/jewellery" className="hover:text-white">Jewellery</Link></li>
            <li><Link href="/mens-fashion" className="hover:text-white">Men&apos;s Wear</Link></li>
            <li><Link href="/womens-fashion" className="hover:text-white">Ladies&apos; Wear</Link></li>
            <li><Link href="/perfumes-fragrances" className="hover:text-white">Perfumes</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Account & Help</h4>
          <ul className="space-y-2 text-slate-400">
            <li><Link href="/account" className="hover:text-white">My Account</Link></li>
            <li><Link href="/orders" className="hover:text-white">My Orders</Link></li>
            <li><Link href="/cart" className="hover:text-white">Cart</Link></li>
            <li><Link href="/wishlist" className="hover:text-white">Wishlist</Link></li>
            <li><Link href="/faq" className="hover:text-white">FAQ</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Company</h4>
          <ul className="space-y-2 text-slate-400">
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms & Conditions</Link></li>
            <li><Link href="/shipping-policy" className="hover:text-white">Shipping Policy</Link></li>
            <li><Link href="/return-policy" className="hover:text-white">Return & Refund</Link></li>
          </ul>
          <div className="mt-4">
            <p className="text-white font-medium mb-2">Newsletter</p>
            <p className="text-slate-400 text-xs">Get updates on offers and new arrivals.</p>
          </div>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Admin</h4>
          <ul className="space-y-2 text-slate-400">
            <li><Link href="/admin/login" className="text-[#FF6500] hover:text-white">Admin Login</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-700 py-4 text-center text-xs text-slate-400">© {new Date().getFullYear()} SarvaCart. All rights reserved. Powered by Shiv Udyog Samuh.</div>
    </footer>
  );
}
