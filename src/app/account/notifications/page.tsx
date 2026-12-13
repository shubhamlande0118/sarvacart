"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/login?next=/account/notifications"; return; }
    const data = await res.json();
    setNotifications(data.notifications || []);
    setUnreadCount(data.unreadCount || 0);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function markRead(id: string) {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, isRead: true }) });
    load();
  }

  return (
    <main className="container-page py-8">
      <h1 className="text-3xl font-bold mb-6">Notifications</h1>
      <p className="text-sm text-slate-600 mb-6">{unreadCount} unread</p>
      {loading ? <p>Loading...</p> : (
        <div className="space-y-3">
          {notifications.length ? notifications.map(n => (
            <div key={n.id} className={`bg-white rounded-2xl border border-slate-200 p-4 flex justify-between items-start ${!n.isRead ? 'border-[#0755B8] bg-blue-50' : ''}`}>
              <div className="flex-1">
                <h3 className="font-semibold text-[#151C2C]">{n.title}</h3>
                <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                <p className="text-xs text-slate-400 mt-2">{new Date(n.createdAt).toLocaleString('en-IN')}</p>
              </div>
              {!n.isRead && <button onClick={() => markRead(n.id)} className="text-xs text-[#0755B8] underline">Mark read</button>}
            </div>
          )) : <div className="bg-white rounded-2xl border p-10 text-center text-slate-600">No notifications.</div>}
        </div>
      )}
    </main>
  );
}
