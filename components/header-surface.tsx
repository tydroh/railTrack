'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
export function HeaderSurface({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    ref = useRef<HTMLElement>(null),
    [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 16);
    const resize = () => {
      if (ref.current)
        document.documentElement.style.setProperty(
          '--site-header-height',
          ref.current.getBoundingClientRect().height + 'px',
        );
    };
    scroll();
    resize();
    window.addEventListener('scroll', scroll, { passive: true });
    const observer = new ResizeObserver(resize);
    if (ref.current) observer.observe(ref.current);
    ref.current?.querySelectorAll('details[open]').forEach((d) => d.removeAttribute('open'));
    return () => {
      window.removeEventListener('scroll', scroll);
      observer.disconnect();
    };
  }, [path]);
  return (
    <header
      ref={ref}
      className="site-header relative z-40 border-b border-line/80"
      data-overlay={path === '/' && !scrolled ? 'true' : undefined}
    >
      {children}
    </header>
  );
}
