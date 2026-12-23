import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, ArrowUpRight, TrainFront } from 'lucide-react';
import { db } from '@/lib/db';
export const metadata: Metadata = { title: 'Усі станції' };
export const dynamic = 'force-dynamic';
export default async function StationsPage() {
  const stations = await db.station.findMany({
    where: {
      OR: [
        { code: { startsWith: 'UZ-' } },
        {
          routeStops: {
            some: {
              route: {
                schedules: {
                  some: {
                    status: 'PUBLISHED',
                    train: { active: true },
                    source: { kind: { not: 'DEMO' } },
                  },
                },
              },
            },
          },
        },
      ],
    },
    orderBy: { name: 'asc' },
  });
  return (
    <div className="container-page py-11">
      <div className="eyebrow">Залізнична мережа</div>
      <h1 className="section-heading mt-2">Станції та зупинки</h1>
      <p className="text-muted mt-3 max-w-xl">
        Відкрийте сторінку станції, щоб побачити табло відправлень, прибуття та доступні напрямки.
      </p>
      <Link href="/map" className="btn btn-light mt-5">
        <MapPin size={17} /> Станції на карті
      </Link>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-9">
        {stations.map((station) => (
          <Link
            href={`/stations/${station.slug}`}
            className="surface p-5 flex gap-3 items-center hover:shadow-soft group transition"
            key={station.id}
          >
            <span className="h-11 w-11 rounded-xl bg-moss text-forest flex items-center justify-center shrink-0">
              <MapPin size={21} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="font-extrabold block group-hover:text-forest">{station.name}</span>
              <span className="text-xs text-muted">{station.region}</span>
            </span>
            <ArrowUpRight size={17} className="text-sage" />
          </Link>
        ))}
      </div>
      {stations.length === 0 && (
        <div className="surface p-8 mt-6 text-muted">
          База даних ще порожня. Виконайте `npm run db:seed`.
        </div>
      )}
    </div>
  );
}
