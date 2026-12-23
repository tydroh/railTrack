import Link from 'next/link';
import { MapPinned } from 'lucide-react';
export default function NotFound() {
  return (
    <div className="container-page py-24 max-w-xl text-center">
      <MapPinned size={46} className="text-sage mx-auto" />
      <h1 className="section-heading mt-5">Здається, не та станція</h1>
      <p className="text-muted mt-4">
        Сторінку не знайдено. Поверніться до пошуку й оберіть потрібний маршрут.
      </p>
      <Link href="/search" className="btn btn-primary mt-7">
        Пошук поїздів
      </Link>
    </div>
  );
}
