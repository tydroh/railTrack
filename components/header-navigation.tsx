'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
export function HeaderNavigation({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname(),
    params = useSearchParams();
  return (
    <nav className="header-main-nav hidden xl:flex items-center" aria-label="Основна навігація">
      {links.map(({ href, label }) => {
        const [base, query] = href.split('?');
        let active = path === base || path.startsWith(base + '/');
        if (base === '/search') active = path === '/' || path === '/search';
        if (base === '/lookup') {
          const trainMode = new URLSearchParams(query).get('mode') === 'train';
          active = trainMode
            ? path === '/lookup' && params.get('mode') === 'train'
            : path === '/stations' ||
              path.startsWith('/stations/') ||
              (path === '/lookup' && (params.get('mode') ?? 'station') === 'station');
        }
        return (
          <Link
            href={href}
            key={href}
            className="nav-link"
            aria-current={active ? 'page' : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
