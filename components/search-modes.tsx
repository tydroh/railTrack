'use client';

import Link from "next/link";
import { Route, MapPin, Hash } from "lucide-react";
export function SearchModes({
  active = "route",
  compact = false,
  home = false,
  onModeChange,
}: {
  active?: "route" | "station" | "train";
  compact?: boolean;
  home?: boolean;
  onModeChange?: (mode: "route" | "station" | "train") => void;
}) {
  const rootPrefix = home ? "/?mode=" : "/lookup?mode=";
  return (
    <nav className="search-modes" aria-label="Спосіб пошуку">
      {([
        { key: "route", href: home ? "/" : "/search", label: "Маршрут", icon: Route },
        {
          key: "station",
          href: rootPrefix + "station",
          label: "Станція / населений пункт",
          icon: MapPin,
        },
        {
          key: "train",
          href: rootPrefix + "train",
          label: "Номер поїзда",
          icon: Hash,
        },
      ] as const).map(({ key, href, label, icon: Icon }) => (
        <Link
          key={key}
          href={href}
          prefetch={onModeChange ? false : undefined}
          onClick={onModeChange ? (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onModeChange(key);
          } : undefined}
          aria-label={label}
          aria-current={active === key ? "page" : undefined}
        >
          <Icon size={16} />
          {compact
            ? key === "station"
              ? "Станція"
              : key === "train"
                ? "№ поїзда"
                : label
            : label}
        </Link>
      ))}
    </nav>
  );
}
