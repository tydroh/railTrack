'use client';
import { useEffect, useState } from 'react';
import type { RouteNotice } from '@/lib/route-notices';
export type RouteAlert = {
  id: string;
  readAt: string | null;
  createdAt: string;
  payload: { notice: RouteNotice; routeLabel: string; from: string; to: string };
};
export function notificationChanged() {
  window.dispatchEvent(new Event('railtrack-notifications'));
}
export function useNotifications() {
  const [data, setData] = useState<{ alerts: RouteAlert[]; unreadCount: number }>({
      alerts: [],
      unreadCount: 0,
    }),
    [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const r = await fetch('/api/alerts', { cache: 'no-store' });
        if (!r.ok) throw Error('Не вдалося перевірити повідомлення.');
        const d = await r.json();
        if (active) {
          setData(d);
          setError('');
        }
      } catch (e) {
        if (active) setError((e as Error).message);
      }
    }
    function resume() {
      if (document.visibilityState === 'visible') void refresh();
    }
    void refresh();
    const timer = setInterval(resume, 30000);
    window.addEventListener('focus', resume);
    window.addEventListener('railtrack-notifications', resume);
    document.addEventListener('visibilitychange', resume);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', resume);
      window.removeEventListener('railtrack-notifications', resume);
      document.removeEventListener('visibilitychange', resume);
    };
  }, []);
  async function markRead(id?: string) {
    const r = await fetch('/api/alerts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : { all: true }),
    });
    if (!r.ok) {
      setError('Не вдалося позначити прочитаним.');
      return;
    }
    setData((d) => ({
      ...d,
      alerts: d.alerts.map((a) =>
        !id || a.id === id ? { ...a, readAt: new Date().toISOString() } : a,
      ),
      unreadCount: id ? Math.max(0, d.unreadCount - 1) : 0,
    }));
    notificationChanged();
  }
  return { ...data, error, markRead };
}
