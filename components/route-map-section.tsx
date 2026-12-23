'use client';
import { useState } from 'react';
import { Map, ChevronDown } from 'lucide-react';
import { MapLoader } from '@/components/map-loader';
import type { RailMapProps } from '@/components/train-map';
export function RouteMapSection(props: RailMapProps) {
  const [open, setOpen] = useState(false);
  return (
    <section className="route-map-section">
      <button
        type="button"
        className="route-map-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Map size={18} />
        <span>{props.stationId ? 'Станція на карті' : 'Маршрут на карті'}</span>
        <ChevronDown size={17} className={open ? 'rotate-180' : ''} />
      </button>
      {open && (
        <div className="route-map-content">
          <MapLoader {...props} />
        </div>
      )}
    </section>
  );
}
