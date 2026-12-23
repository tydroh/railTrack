import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AccountSettings } from '@/components/account-settings';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
export const metadata: Metadata = { title: 'Мій профіль' };
export const dynamic = 'force-dynamic';
export default async function AccountPage() {
  const user = await getSession();
  if (!user) redirect('/login?next=%2Faccount');
  const count = await db.favorite.count({ where: { userId: user.id } });
  return (
    <main className="container-page account-page">
      <div className="account-page-heading">
        <h1>Профіль</h1>
        <p>Особисті дані та налаштування входу.</p>
      </div>
      <AccountSettings
       
        name={user.name}
        email={user.email}
        favoriteCount={count}
        memberSince={user.createdAt.toLocaleDateString('uk-UA', {
          timeZone: 'Europe/Kyiv',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
        isAdmin={user.role === 'ADMIN'}
      />
    </main>
  );
}
