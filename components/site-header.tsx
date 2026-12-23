import { HeaderSurface } from '@/components/header-surface';
import { HeaderNavigation } from '@/components/header-navigation';
import { NotificationBell } from '@/components/notification-bell';
import Link from 'next/link';
import {
  TrainFront,
  MapPin,
  ArrowRightLeft,
  Bell,
  Heart,
  LogIn,
  ShieldCheck,
  BookOpen,
  Menu,
} from 'lucide-react';
import { getSession } from '@/lib/auth';
const links = [
  { href: '/search', label: 'Знайти поїзд', icon: ArrowRightLeft },
  { href: '/lookup?mode=station', label: 'Станції', icon: MapPin },
  { href: '/lookup?mode=train', label: 'Номер поїзда', icon: TrainFront },
  { href: '/changes', label: 'Зміни', icon: Bell },
  { href: '/planner', label: 'Планувальник', icon: TrainFront },
  { href: '/guide', label: 'Довідник', icon: BookOpen },
  { href: '/favorites', label: 'Збережене', icon: Heart },
];
export async function SiteHeader() {
  const session = await getSession();
  return (
    <HeaderSurface>
      <div className="container-page flex min-h-[78px] items-center justify-between gap-5">
        <Link href="/" className="site-brand flex items-center gap-3 shrink-0">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest text-white">
            <TrainFront size={23} />
          </span>
          <span className="text-xl tracking-[-.04em] font-extrabold text-ink">
            railtrack<span className="text-forest">.</span>
            <span className="text-sm font-bold text-muted">ua</span>
          </span>
        </Link>
        <HeaderNavigation links={links.map(({ href, label }) => ({ href, label }))} />
        {session && (
          <div className="ml-auto xl:ml-0">
            <NotificationBell />
          </div>
        )}
        <div className="hidden sm:flex items-center gap-2">
          {session ? (
            <>
              <Link href="/account" className="btn btn-light !py-[10px] text-sm">
                {session.name}
              </Link>
              {session.role === 'ADMIN' && (
                <Link href="/admin" className="btn btn-soft !py-[10px] text-sm">
                  <ShieldCheck size={16} /> Адмін
                </Link>
              )}
            </>
          ) : (
            <Link className="btn btn-light !py-[10px] text-sm" href="/login">
              <LogIn size={16} /> Увійти
            </Link>
          )}
        </div>
        <details className="xl:hidden relative group">
          <summary
            aria-label="Відкрити меню"
            className="list-none flex items-center justify-center h-10 w-10 rounded-xl border border-line cursor-pointer"
          >
            <Menu size={21} />
          </summary>
          <div className="absolute right-0 top-12 bg-white text-ink w-64 rounded-2xl shadow-xl border border-line p-2">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                href={href}
                key={href}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-moss"
              >
                <Icon size={17} />
                {label}
              </Link>
            ))}
            <div className="border-t border-line mt-2 pt-2">
              <Link
                href={session ? '/account' : '/login'}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-moss"
              >
                {session ? 'Профіль' : 'Увійти в акаунт'}
              </Link>
              {session?.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm hover:bg-moss"
                >
                  Адмінпанель
                </Link>
              )}
            </div>
          </div>
        </details>
      </div>
    </HeaderSurface>
  );
}
