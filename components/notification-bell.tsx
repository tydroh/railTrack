'use client';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useNotifications } from '@/components/use-notifications';
export function NotificationBell() {
  const { unreadCount } = useNotifications();
  return (
    <Link
      href="/notifications"
      className="notification-bell"
      aria-label={`Сповіщення: ${unreadCount} непрочитаних`}
      title="Сповіщення про ваші маршрути"
    >
      <Bell size={20} />
      {unreadCount > 0 && <span>{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </Link>
  );
}
