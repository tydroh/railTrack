'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Search, MapPin, Heart, UserRound } from 'lucide-react';
export function MobileNav() {
  const path = usePathname();
  return (
    <nav className="mobile-rail-nav" aria-label="Швидка навігація">
      {[
        { href: '/search', label: 'Пошук', icon: Search },
        { href: '/lookup?mode=station', label: 'Станції', icon: MapPin },
        { href: '/favorites', label: 'Збережене', icon: Heart },
        { href: '/account', label: 'Профіль', icon: UserRound },
      ].map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={
            (
              href === '/search'
                ? path === '/' || path === '/search'
                : href.startsWith('/lookup')
                  ? path === '/lookup' || path.startsWith('/stations')
                  : path === href
            )
              ? 'page'
              : undefined
          }
        >
          <Icon size={21} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
