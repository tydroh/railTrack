import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { AdminConsole } from '@/components/admin-console';
export const metadata: Metadata = { title: 'Адміністрування' };
export const dynamic = 'force-dynamic';
export default async function AdminPage() {
  const user = await getSession();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/account');
  return (
    <div className="container-page py-10">
      <div className="eyebrow flex gap-2 items-center">
        <ShieldCheck size={15} /> Адміністрування
      </div>
      <h1 className="section-heading mt-2">Управління RailTrack UA</h1>
      <p className="text-muted text-sm mt-3 mb-7 max-w-2xl">
        Робота з реальними даними, версіями графіків, винятками календарів і повідомленнями про
        зміни. Усі операції виконуються з авторизацією адміністратора.
      </p>
      <AdminConsole />
    </div>
  );
}
