import { getCurrentUser } from "@/lib/auth";
import { notFound } from "next/navigation";
import AdminLayoutClient from "./_components/AdminLayoutClient";

const ADMIN_NAV = [
  { name: "Dashboard", href: "/admin", icon: "LayoutDashboard" },
  { name: "Products", href: "/admin/products", icon: "ShoppingCart" },
  { name: "Categories", href: "/admin/categories", icon: "Package" },
  { name: "Orders", href: "/admin/orders", icon: "CreditCard" },
  { name: "Customers", href: "/admin/customers", icon: "Users" },
  { name: "Inventory", href: "/admin/inventory", icon: "TrendingUp" },
  { name: "Coupons", href: "/admin/coupons", icon: "TagIcon" },
  { name: "Returns", href: "/admin/returns", icon: "FileText" },
  { name: "Refunds", href: "/admin/refunds", icon: "FileText" },
  { name: "Reviews", href: "/admin/reviews", icon: "HelpCircle" },
  { name: "Banners", href: "/admin/banners", icon: "BarChart3" },
  { name: "Serviceable PINs", href: "/admin/serviceable-pincodes", icon: "Shield" },
  { name: "Settings", href: "/admin/settings", icon: "Settings" },
  { name: "Support", href: "/admin/support", icon: "HelpCircle" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const currentUser = await getCurrentUser();

  // No session → login page, render without admin shell
  if (!currentUser) {
    return <>{children}</>;
  }

  // Not an admin → blocked
  if (currentUser.role !== "admin") {
    return notFound();
  }

  return (
    <AdminLayoutClient user={currentUser} nav={ADMIN_NAV}>
      {children}
    </AdminLayoutClient>
  );
}
