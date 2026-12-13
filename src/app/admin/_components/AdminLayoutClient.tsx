"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const ICON_TEXT: Record<string, string> = {
  LayoutDashboard: "Dashboard",
  ShoppingCart: "Cart",
  Package: "Box",
  CreditCard: "Card",
  Users: "Users",
  TrendingUp: "Chart",
  TagIcon: "Tag",
  FileText: "Doc",
  HelpCircle: "Help",
  BarChart3: "Chart",
  Shield: "Shield",
  Bell: "Bell",
  LogOut: "Logout",
};

const ICON_MAP: Record<string, string> = {
  LayoutDashboard: "Dashboard",
  ShoppingCart: "Cart",
  Package: "Box",
  CreditCard: "Card",
  Users: "Users",
  TrendingUp: "Chart",
  TagIcon: "Tag",
  FileText: "Doc",
  HelpCircle: "Help",
  BarChart3: "Chart",
  Shield: "Shield",
  Bell: "Bell",
  LogOut: "Logout",
};

interface AdminLayoutClientProps {
  user: { fullName: string; email: string; role: string };
  nav: Array<{ name: string; href: string; icon: string }>;
  children: React.ReactNode;
}

export default function AdminLayoutClient({ user, nav, children }: AdminLayoutClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/");
  };

  return (
    <div className="flex h-screen bg-[#F7F8FC]">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#071A36] text-white transition-transform duration-300 ${collapsed ? "-translate-x-full" : "translate-x-0"} lg:relative lg:translate-x-0`}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-white/10 shrink-0">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="text-[#FF6500] font-bold text-lg tracking-tight">Sarva</span><span className="text-[#0755B8] font-bold text-lg tracking-tight">Cart</span>
          </Link>
          <button onClick={() => setCollapsed(!collapsed)} className="lg:hidden p-2 text-white hover:bg-white/10 rounded-lg">☰</button>
        </div>
        <nav className="mt-4 space-y-1 px-3">
          {nav.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.name} href={item.href} className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition ${isActive ? "bg-[#0755B8] text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
                {ICON_MAP[item.icon] || item.name}
                {!collapsed && item.name}
              </Link>
            );
          })}
          <div className="mt-8 pt-4 border-t border-white/10">
            <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 text-sm text-slate-300 hover:bg-white/10 rounded-lg text-left w-full">
              Logout
              {!collapsed && "Sign Out"}
            </button>
          </div>
        </nav>
      </aside>

      <div className={`flex-1 flex flex-col overflow-hidden ${collapsed ? "lg:pl-0" : "lg:pl-64"}`}>
        <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setCollapsed(!collapsed)} className="lg:hidden p-2 text-[#151C2C] hover:bg-slate-100 rounded-lg">☰</button>
            <span className="font-bold text-xl tracking-tight">Admin</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-sm text-slate-500">
              <span className="text-sm text-slate-500">Bell</span> <span className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full">3</span>
            </div>
            <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
              <div className="text-right hidden md:block">
                <p className="text-sm font-medium text-[#151C2C]">{user.fullName}</p>
                <p className="text-xs text-slate-500">{user.role}</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-[#0755B8] flex items-center justify-center text-white text-xs font-bold">{user.fullName.charAt(0)}</div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}