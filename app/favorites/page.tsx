import type { Metadata } from 'next';
import Link from 'next/link';
import { Heart, LogIn } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { FavoritesManager } from '@/components/favorites-manager';
import { RouteAlerts } from '@/components/route-alerts';
export const metadata: Metadata = { title: 'Мої маршрути' };
export const dynamic = 'force-dynamic';
export default async function FavoritesPage() {
  const user = await getSession();
  if (!user)
    return (
      <div className="container-page favorites-welcome">
        <section className="favorites-welcome-panel">
          <div className="favorites-welcome-icon" aria-hidden="true">
            <Heart size={30} />
          </div>
          <span className="favorites-welcome-label">Ваші напрямки — поруч</span>
          <h1>Збережені маршрути</h1>
          <p>Зберігайте свої поїздки та отримуйте повідомлення про зміни розкладу.</p>
          <div className="favorites-welcome-actions">
            <Link href="/login?next=%2Ffavorites" className="btn btn-primary">
              <LogIn size={17} /> Увійти
            </Link>
            <Link href="/register?next=%2Ffavorites" className="btn btn-light">
              Створити акаунт
            </Link>
          </div>
          <Link href="/search" className="favorites-back-search">
            Перейти до пошуку поїздів →
          </Link>
        </section>
      </div>
    );
  return (
    <div className="container-page py-11">
      <div className="eyebrow">Персональний розклад</div>
      <h1 className="section-heading mt-2">Збережені маршрути</h1>
      <p className="text-muted text-sm mt-3 mb-8">
        Швидкий доступ до напрямків, якими користуєтеся найчастіше.
      </p>
      <RouteAlerts />
      <FavoritesManager />
    </div>
  );
}
