import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import DashboardClient from "./_components/DashboardClient";

export default async function AdminDashboard() {
  const user = await requireAdmin().catch(() => null);
  if (!user) return notFound();

  return <DashboardClient user={user} />;
}
