import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { RouteAlerts } from '@/components/route-alerts';
export const dynamic = 'force-dynamic';
export default async function NotificationsPage() {
  if (!(await getSession())) redirect('/login?next=%2Fnotifications');
  return (
    <div className="container-page py-10 max-w-4xl">
      <div className="eyebrow">Ваші маршрути під наглядом</div>
      <h1 className="section-heading mt-2 mb-7">Повідомлення</h1>
      <RouteAlerts full />
    </div>
  );
}
