import type { Metadata } from 'next';
import { MapPin } from 'lucide-react';
import { MapLoader } from '@/components/map-loader';
export const metadata: Metadata = { title: 'Карта станцій' };
export default function MapPage() {
  return (
    <div className="container-page py-10">
      <div className="eyebrow">Огляд мережі</div>
      <h1 className="section-heading mt-2">Станції на карті</h1>
      <p className="text-sm text-muted mt-3 mb-8">
        Зупинки та схеми приміських маршрутів за офіційними координатами Львівської залізниці.
        Оберіть напрямок або натисніть станцію.
      </p>
      <MapLoader />
    </div>
  );
}
