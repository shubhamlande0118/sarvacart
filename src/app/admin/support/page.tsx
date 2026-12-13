"use client";
import { useEffect, useState } from "react";

interface SupportTicket {
  id: string;
  subject: string;
  message: string;
  status: string;
  priority: string;
  createdAt: string;
}

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      const res = await fetch("/api/admin?resource=support", { cache: "no-store" });
      const data = await res.json();
      setTickets(data.support || []);
    } catch (e) {
      setErr("Failed to load support tickets");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#151C2C]">Support Tickets</h1>
          <p className="text-slate-600">View and manage customer support tickets.</p>
        </div>
      </div>

      {err && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{err}</div>}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">Loading support tickets...</div>
      ) : tickets.length ? (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Subject</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Status</th>
                <th className="p-3 text-left text-slate-500 text-sm font-medium">Priority</th>
                <th className="p-3 text-right text-slate-500 text-sm font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3 font-medium text-[#151C2C]">{t.subject}</td>
                  <td className="p-3 text-slate-600">{t.status}</td>
                  <td className="p-3 text-slate-600">{t.priority}</td>
                  <td className="p-3 text-right">
                    <button className="text-xs px-2 py-1 rounded border text-slate-600 hover:text-[#0755B8]" title="View Details">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">No support tickets found.</div>
      )}
    </div>
  );
}